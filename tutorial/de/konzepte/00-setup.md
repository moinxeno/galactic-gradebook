# 00 — Setup: DevContainer, Podman, Projekt

> **Zeit:** ca. 30 Minuten Lesen · der praktische Teil ist [Kapitel 00](../build/00-projekt-anlegen.md)

## Ziel

Du verstehst, warum das Projekt in einem Container lebt, was jede Zeile von `devcontainer.json`
und `post-create.sh` aus der Vorlage tut, und warum `vite.config.ts` `host: '0.0.0.0'` braucht.
Die Schritte selbst stehen in [Kapitel 00](../build/00-projekt-anlegen.md); diese Seite ist das
*Warum* dahinter.

## Zwei Repos, nicht eins

**Dein Projekt gehört nicht in dieses Repository.** Leg es daneben:

```
~/projects/nodejs/
  galactic-gradebook/     ← dieses Repository (Tutorial, Snapshots, Referenz), nur lesen
    tutorial/
    steps/
    reference/
  my-gradebook/           ← dein Nachbau, ein eigenes Repository
```

Der Grund ist nicht Ordnung: Dein Nachbau soll eine eigene Git-Historie bekommen, und du sollst
ihn wegwerfen und neu anfangen können, ohne dieses Repository anzufassen. Auch der Ordnername
zählt ein wenig: Er wird zum Paketnamen, und `my-gradebook` passt zu den Snapshots in `steps/`,
sodass ein `diff` gegen sie nur echte Unterschiede zeigt.

Dieses Repository hat **einen** DevContainer im Wurzelverzeichnis, der Referenz und Playground
gemeinsam bedient. Deiner ist einer für ein einzelnes Projekt — der Normalfall und etwas
einfacher.

## Warum überhaupt ein Container

Node-Projekte ziehen **plattformspezifische Binaries** an (esbuild, rollup, sharp …). Ein
`npm install` auf dem Mac legt `darwin-arm64`-Binaries ab, die unter Linux nicht laufen. Der
Container macht daraus eine feste, reproduzierbare Umgebung — dasselbe Argument, mit dem du
Build-Jobs containerisierst. Und Node brauchst du auf deinem Rechner gar nicht.

## Die Konfiguration

Die Vorlage in [`vorlagen/.devcontainer/`](../../vorlagen/.devcontainer/) ist das, was
[Kapitel 00](../build/00-projekt-anlegen.md) in dein Projekt kopiert. Hier ist sie Stück für
Stück.

<!-- from: tutorial/vorlagen/.devcontainer/devcontainer.json -->
```jsonc
{
  "name": "Galactic Gradebook (my rebuild)",
  "image": "mcr.microsoft.com/devcontainers/typescript-node:24-bookworm",
```

Das offizielle DevContainer-Image bringt Node, npm, git und ein paar Bequemlichkeiten mit.
`24` ist die Node-Hauptversion, `bookworm` die Debian-Basis.

<!-- example -->
```jsonc
  // NOT present in this template
  "runArgs": ["--userns=keep-id"],
```

Diesen Eintrag findest du in fast jeder Podman-Anleitung: er sorgt dafür, dass Dateien, die du
im Container anlegst, auf dem Host weiterhin dir gehören. **Ob du ihn brauchst, hängt davon
ab, wie deine Podman-Maschine läuft.**

```bash
podman machine inspect podman-machine-default --format '{{.Rootful}}'
podman info --format '{{.Host.Security.Rootless}}'
```

| Maschine | Bedeutung |
| --- | --- |
| **rootful** (`Rootful: true`) | Es gibt keine User-Namespace-Abbildung. `keep-id` wird ignoriert und ist überflüssig. |
| **rootless** | Deine UID wird auf eine Subordinate-UID abgebildet. Ohne `keep-id` gehören die Dateien einer fremden UID — dann brauchst du ihn. |

Nachgemessen auf einer **rootful** Maschine, mit und ohne den Schalter:

```
uid_map:  0  0  4294967295      ← in beiden Fällen identisch
Datei im Container als UID 1000 angelegt  ->  auf dem Host: uid 503
```

`0 0 4294967295` ist die Identitätsabbildung — es gibt schlicht nichts umzurechnen. Podman
ignoriert `keep-id` in diesem Modus.

> Merk dir den Reflex, nicht das Ergebnis: Eine verbreitete Empfehlung kann völlig richtig
> sein — für eine andere Betriebsart. Zwei Zeilen `podman info` beantworten, ob sie auf dich
> zutrifft.

<!-- from: tutorial/vorlagen/.devcontainer/devcontainer.json -->
```jsonc
  "mounts": [
    "source=my-gradebook-node-modules,target=${containerWorkspaceFolder}/node_modules,type=volume"
  ],
```

**Der wichtigste Eintrag der ganzen Datei.** Der Projektordner wird vom Host in den Container
gemountet. Läge `node_modules` mit darin, hättest du zwei Probleme:

**Tempo.** Ein Bind-Mount über die Podman-VM ist bei vielen kleinen Dateien dramatisch
langsamer. Gemessen in genau diesem Projekt, 3000 kleine Dateien schreiben:

```
Bind-Mount:    3059 ms
Named Volume:    86 ms      → Faktor 36
```

`node_modules` hat hier **über 10.000 Dateien**. Jedes `npm install` und jeder Start des
Dev-Servers zahlt diesen Aufschlag.

**Binärdateien.** Eine Installation auf dem Mac legt `darwin-arm64`-Binaries von esbuild und
rollup ab, die im Linux-Container nicht laufen — und umgekehrt.

Das Named Volume legt `node_modules` daneben: im Container sichtbar, auf dem Host nicht.

<!-- example -->
```jsonc
  "postCreateCommand": "bash .devcontainer/post-create.sh",
```

Läuft **einmalig**, nachdem der Container gebaut wurde. Das Skript korrigiert den Eigentümer
des frisch angelegten Volumes — ein neues Volume gehört `root`, und `npm install` scheitert
sonst mit `EACCES` —, legt das Projekt an, falls es noch keines gibt (nächster Abschnitt), und
installiert die Abhängigkeiten.

Zu den **Ports** steht in der Vorlage bewusst gar nichts. Das ist kein Vergessen, sondern die
Lehre aus einem Fehler.

Es gibt drei Wege, an einen Port im Container zu kommen:

| Weg | Wirkung |
| --- | --- |
| gar nichts eintragen | VS Code erkennt den lauschenden Prozess selbst und leitet automatisch weiter |
| `"forwardPorts": [5173]` | dasselbe, nur explizit angekündigt |
| `"appPort": ["5173:5173"]` | wird zu einem echten `podman run -p`, veröffentlicht den Port für alle |

**Nimm genau einen.** Kombinierst du `appPort` mit VS Codes Weiterleitung, entstehen zwei
Weiterleitungen auf demselben Port: podman veröffentlicht ihn, und VS Codes eigene zeigt dann
auf den bereits veröffentlichten Port — also auf sich selbst — und hängt.

> **Das Fehlerbild ist gemein:** `localhost:5173` **antwortet**, `127.0.0.1:5173` **hängt**.
> macOS löst `localhost` zuerst nach `::1` auf und trifft den intakten IPv6-Socket; nur wer
> `127.0.0.1` eintippt, landet auf dem kaputten IPv4-Socket. Es sieht aus, als funktioniere
> die App „manchmal".
>
> Diagnose:
> ```bash
> lsof -nP -iTCP:5173 -sTCP:LISTEN
> ```
> Zwei Zeilen — ein `Code Helper` **und** `gvproxy` — sind der Beweis. Die VS-Code-Weiterleitung
> überlebt den Container und sogar das Schließen des Fensters; sie hängt am Anwendungsprozess.
> Entfern sie im **Ports**-Panel oder beende VS Code mit `Cmd+Q`.

Damit die automatische Weiterleitung überhaupt greifen kann, muss Vite auf `0.0.0.0` lauschen
— dazu gleich mehr.

Startest du den Container über die **CLI** statt in VS Code, gibt es keine automatische
Weiterleitung; dann brauchst du `appPort` — und darfst das Projekt währenddessen nicht
zusätzlich in VS Code öffnen.

<!-- example -->
```jsonc
  "remoteUser": "node",
  "customizations": { "vscode": { "extensions": [ ... ] } }
}
```

Nicht als `root` arbeiten, und VS Code im Container gleich die richtigen Erweiterungen geben
(Volar für Vue, ESLint, Prettier, Tailwind IntelliSense, Vitest Explorer).

## Das Henne-Ei-Problem

Kein Node auf deinem Rechner heißt: Du kannst dort kein `npm create` ausführen. Ein DevContainer
für ein Node-Projekt setzt aber meist voraus, dass das Projekt schon existiert — sein
`postCreateCommand` führt `npm install` aus, und das braucht eine `package.json`. Ohne sie
startet der Container, und du sitzt in einem leeren Ordner.

`post-create.sh` löst das, indem der Container das Projekt beim ersten Start selbst anlegt:

| Schritt | Warum so |
| --- | --- |
| `if [ ! -f package.json ]` | Nur beim allerersten Start. Danach führt das Skript nur noch `npm install` aus — beliebig oft wiederholbar. |
| `create-vite … --template vue-ts` | Vue 3 + Vite + TypeScript, **sonst nichts**. Router, Pinia, ESLint, Vitest kommen in den Kapiteln, die sie brauchen — siehe unten. |
| `create-vite@9`, Hauptversion fest | Dein Gerüst muss zu `steps/00-scaffold` passen. Ein offenes `create-vite@latest` würde eines Tages andere Dateien erzeugen, und niemand wüsste, warum der Diff laut ist. |
| `--no-interactive --no-immediate` | Keine Fragen (in einem `postCreateCommand` gibt es niemanden, der antwortet), und danach nicht den Dev-Server starten — sonst endete das Skript nie. |
| ins `/tmp` anlegen, dann kopieren | create-vite weigert sich bei einem nicht leeren Ordner, und deiner enthält schon `.devcontainer/`, `vite.config.ts` und den Mount-Punkt für `node_modules`. |
| `cp -rn` | `-n`: nie überschreiben. Die `vite.config.ts` der Vorlage mit den Container-Einstellungen muss gegen die schlichte aus dem Gerüst gewinnen. |
| Fehlermeldung statt stillem Scheitern | Ohne Netz schlägt das Anlegen fehl. Das Skript sagt, wie man es erneut startet: `bash .devcontainer/post-create.sh`. |

### Warum create-vite und nicht create-vue

`npm create vue@latest` fragt nach Router, Pinia, Vitest, ESLint und Prettier und baut alles am
ersten Tag ein. Das ist bequem für jemanden, der weiß, was jedes Teil tut, und verwirrend für
jemanden, der es nicht weiß: vierzig Dateien, von denen du die Hälfte wochenlang nicht anfasst.

`create-vite` mit `vue-ts` gibt dir das Minimum. Jedes weitere Werkzeug kommt in dem Kapitel,
in dem es ein Problem löst, das du gerade hattest — ESLint in Kapitel 02, der Router in 06,
Pinia in 08, Vitest in 19. Du installierst jedes selbst, also weißt du, warum es da ist. Die
Tabelle in der [README der Build-Spur](../build/README.md) zeigt, welches Kapitel was ergänzt.

## VS Code auf Podman umstellen

Einmalig, in deinen Benutzereinstellungen (`settings.json`):

<!-- example -->
```json
"dev.containers.dockerPath": "podman"
```

Ohne das tut *Reopen in Container* schlicht nichts, oder du bekommst „Docker not found". Ohne
VS Code erledigt die CLI dieselbe Arbeit:

```bash
npx @devcontainers/cli up --workspace-folder . --docker-path podman
```

## Vite im Container

Die Vorlage bringt ihre eigene `vite.config.ts` mit, und `cp -n` behält sie. Neben dem Plugin
`vue()` hat sie genau eine Ergänzung — den Block `server`:

<!-- from: reference/vite.config.ts -->
```ts
server: {
  host: '0.0.0.0',
  port: 5173,
  strictPort: true,
  watch: { usePolling: true, interval: 300 },
},
```

Jede Zeile hat einen Grund:

- **`host: '0.0.0.0'`** — standardmäßig lauscht Vite nur auf `localhost`, und *im Container* ist
  das der Container selbst. Von außen käme nichts an, mit oder ohne Port-Weiterleitung.
  `0.0.0.0` heißt „auf allen Netzwerkschnittstellen".
- **`port: 5173`** — fest, damit du im Browser immer dieselbe Adresse hast.
- **`strictPort: true`** — ohne weicht Vite still auf 5174 aus, wenn der Port belegt ist. Die
  Weiterleitung zeigt dann ins Leere, und du suchst den Fehler an der falschen Stelle.
- **`watch.usePolling`** — durch einen Bind-Mount vom Host in den Container kommen keine
  inotify-Ereignisse an. Ohne Polling bemerkt Vite Dateiänderungen **nie**: Hot Reload feuert
  nicht, und selbst ein harter Reload liefert weiter die alte Fassung aus dem Modulgraphen. Das
  kostet etwas CPU, ist aber der Unterschied zwischen „läuft" und „ich verstehe nicht, warum sich
  nichts ändert".

Tailwind, die Vue DevTools und der Alias `@` kommen später in dieselbe Datei — in den Kapiteln
00, 01 und 04.

## Was die npm-Skripte tun

Nach dem Gerüst gibt es drei, und Kapitel 00 ergänzt ein viertes:

| Skript | Bedeutung |
| --- | --- |
| `dev` | Dev-Server mit Hot Reload. Kein Build — Vite liefert deine Dateien direkt als ES-Module aus, deshalb startet er in Millisekunden. |
| `build` | Typprüfung plus Produktions-Build nach `dist/`. Nur das gehört auf einen Server. |
| `preview` | Liefert `dist/` aus, damit du den Produktionsstand lokal prüfen kannst. |
| `type-check` | `vue-tsc --build`, der TypeScript-Compiler, der `.vue`-Dateien versteht. Prüft nur, erzeugt nichts. Kommt in Kapitel 00 dazu. |

`lint` und `format` folgen in Kapitel 02, `test:unit` in Kapitel 19. Was `package.json`, die
Lockfile und `-D` bedeuten, steht in [Projektanatomie und npm](16-projektanatomie.md).

> **Anders als gewohnt**
> `npm run dev` **baut nicht**. Der Browser bekommt deine Quelldateien fast unverändert; nur
> was er anfordert, wird umgewandelt. Deshalb ist es egal, wie groß das Projekt wird.

## Stolperfallen

| Symptom | Ursache |
| --- | --- |
| *Reopen in Container* tut nichts | `dev.containers.dockerPath` nicht auf `podman` gesetzt |
| `Cannot connect to Podman` | `podman machine start` vergessen |
| Container läuft, aber im Ordner liegt keine `package.json` | das Anlegen ist gescheitert (kein Netz) — Ausgabe von post-create lesen, dann `bash .devcontainer/post-create.sh` |
| Dateien auf dem Host gehören nicht dir | rootless Maschine ohne `--userns=keep-id` — prüfen mit `podman info --format '{{.Host.Security.Rootless}}'` |
| `EACCES` bei `npm install` | Volume gehört noch `root` — dafür ist `post-create.sh` da |
| Browser erreicht 5173 nicht | `host: '0.0.0.0'` fehlt — nicht einmal VS Code kommt an `localhost` |
| `localhost:5173` geht, `127.0.0.1:5173` hängt | zwei konkurrierende Weiterleitungen — `appPort` neben VS Codes eigener |
| Änderungen erscheinen nicht | `watch.usePolling` fehlt |
| `Cannot find module 'esbuild-linux-arm64'` | `node_modules` vom Host durchgereicht statt eines Named Volumes |

## Selbstcheck

- [ ] Du kannst erklären, warum das Gerüst im Container entsteht und nicht auf deinem Rechner
- [ ] Du weißt, warum das Skript mit `cp -n` kopiert und nicht mit `cp`
- [ ] <http://127.0.0.1:5173> antwortet **auch** — sonst hast du zwei Weiterleitungen
- [ ] `lsof -nP -iTCP:5173 -sTCP:LISTEN` zeigt genau **eine** Zeile
- [ ] Eine im Container angelegte Datei gehört auf dem Host dir (`ls -l`)
- [ ] Du kannst sagen, was kaputtgeht, wenn `host: '0.0.0.0'` oder `usePolling` fehlt

## In der Referenz

- [`tutorial/vorlagen/`](../../vorlagen/) — die Vorlage, mit der dein Projekt beginnt
- [`steps/00-scaffold/`](../../../steps/00-scaffold/) — so sieht das Projekt nach Kapitel 00 aus
- `.devcontainer/devcontainer.json`, `.devcontainer/post-create.sh` — der Container dieses Repositorys (Referenz + Playground)
