# Kapitel 00 — Das Projekt anlegen

> **Zeit:** ca. 45–60 min
> **Konzepte:** [Setup](../concepts/00-setup.md), [Projektanatomie und npm](../concepts/16-project-anatomy.md)

## Wo du stehst

Bevor du anfängst, sollten auf deinem Rechner drei Dinge bereit sein. Podman läuft (du startest es mit
`podman machine start`), in VS Code ist die Extension *Dev Containers* installiert, und in deinen
Benutzereinstellungen steht `"dev.containers.dockerPath": "podman"`. Node musst du auf deinem Rechner
**nicht** installieren, denn alles, was Node braucht, läuft später in einem Container.

## Was dazukommt

Am Ende dieses Kapitels hast du ein leeres Vue-3-Projekt mit Vite und TypeScript, das in einem
DevContainer läuft. Außerdem fügst du Tailwind hinzu, das erste Paket, das du selbst installierst.
Dabei belassen wir es absichtlich. Router, Store, Tests und Linter kommen jeweils in dem Kapitel dazu,
das sie zum ersten Mal braucht. So weißt du bei jedem Werkzeug, warum es in deinem Projekt ist.

```mermaid
flowchart TD
  html["+ index.html"] --> main["+ src/main.ts<br/>createApp(App)"]
  main --> App["+ src/App.vue"]
  main --> css["+ src/assets/main.css<br/>@import 'tailwindcss'"]
  vite["+ vite.config.ts<br/>vue() + tailwindcss()"] -.liefert aus.-> html
  classDef new stroke-width:3px
  class html,main,App,css,vite new
```

## Der Weg

1. **Lege den Projektordner neben diesem Repository an, nicht darin.** Dein Nachbau verdient eine
   eigene Git-Historie, und du sollst ihn löschen und neu beginnen können, ohne das Tutorial anzufassen.
   Die beiden Ordner liegen nebeneinander:

   ```
   ~/projects/nodejs/
     galactic-gradebook/   ← dieses Repository (Tutorial + Referenz), nur lesen
     my-gradebook/         ← dein Nachbau, ein eigenes Repository
   ```

   Nenne den Ordner bitte `my-gradebook`. Aus dem Ordnernamen wird der Paketname in der `package.json`,
   und weil die Snapshots in diesem Repository denselben Namen verwenden, zeigt ein `diff` zwischen
   deinem Projekt und einem Snapshot nur echte Unterschiede.

2. **Kopiere die Vorlage.** Der Ordner [`tutorial/templates/`](../../templates/) enthält die wenigen
   Dateien, die dein Projekt braucht, bevor es starten kann. Kopiere sie alle in deinen leeren Ordner
   und achte darauf, dass auch der Ordner mitkommt, dessen Name mit einem Punkt beginnt:

   ```bash
   mkdir -p ~/projects/nodejs/my-gradebook
   cp -a ~/projects/nodejs/galactic-gradebook/tutorial/templates/. ~/projects/nodejs/my-gradebook/
   ```

   Damit bekommst du zwei Dinge: `.devcontainer/`, das den Container beschreibt, und `vite.config.ts`,
   das Vite bereits so einstellt, dass es darin funktioniert. Die Seite
   [Setup](../concepts/00-setup.md) erklärt, warum jede Zeile da steht. Die Minuten, in denen der
   Container baut, sind eine gute Gelegenheit, sie zu lesen.

3. **Öffne den Ordner in VS Code, rufe die Befehlspalette auf und wähle *Dev Containers: Reopen in
   Container*.** Der erste Start dauert ein paar Minuten, und es lohnt sich, dabei das Log zu
   verfolgen.

   Sobald der Container läuft, startet das Skript `.devcontainer/post-create.sh` und stellt fest, dass
   es noch keine `package.json` gibt. Damit löst es ein Henne-Ei-Problem: Um ein Projekt anzulegen,
   brauchst du Node, Node gibt es aber nur im Container, und der Container wird normalerweise für ein
   Projekt gebaut, das schon existiert. Das Skript legt das Projekt deshalb **im** Container an, mit
   einem Befehl wie diesem:

   ```bash
   npx create-vite@9 my-gradebook --template vue-ts --no-interactive
   ```

   Es erzeugt das Projekt zuerst in einem temporären Ordner und kopiert das Ergebnis dann in deinen,
   **ohne etwas zu überschreiben**. Deine `vite.config.ts` aus der Vorlage hat also Vorrang vor der
   schlichten, die das Gerüst erzeugt. Zum Schluss führt es `npm install` aus. Du kannst das Skript
   jederzeit mit `bash .devcontainer/post-create.sh` erneut starten. Gibt es schon eine `package.json`,
   installiert es nur die Abhängigkeiten.

4. **Starte den Entwicklungsserver.** Öffne in VS Code ein Terminal, das automatisch im Container
   läuft, und gib ein:

   ```bash
   npm run dev
   ```

   Öffne nun <http://localhost:5173> im Browser auf deinem Rechner. Du solltest die Startseite sehen,
   die Vite mitliefert.

5. **Schau dich um, bevor du etwas änderst.** Öffne `index.html`, dann `src/main.ts`, dann
   `src/App.vue`. In dieser Reihenfolge lädt auch der Browser die Dateien, und beim Lesen siehst du so,
   wie die Seite zum Leben erwacht. Die Seite
   [Projektanatomie und npm](../concepts/16-project-anatomy.md) geht jede Datei durch, die das Gerüst
   angelegt hat, einschließlich der drei `tsconfig`-Dateien.

6. **Räume auf.** Die Startseite ist eine Vorführung, und wir wollen mit einer leeren Fläche beginnen,
   damit du jede Zeile im Projekt verstehst. Entferne die Beispieldateien:

   ```bash
   rm -r src/components src/assets src/style.css public/icons.svg README.md
   ```

   `public/favicon.svg` behalten wir, weil der Browser-Tab weiterhin ein Icon braucht.

7. **Ergänze ein `type-check`-Skript.** Das Gerüst prüft deine Typen nur als Teil von `build`. Im
   Verlauf des Tutorials willst du diese Prüfung auch allein ausführen können, ohne gleich einen Build
   zu erzeugen. Füge deshalb im Abschnitt `scripts` der `package.json` eine Zeile hinzu:

   <!-- example -->
   ```json
   "type-check": "vue-tsc --build"
   ```

8. **Füge Tailwind hinzu, dein erstes Paket.** Eine Bibliothek hinzuzufügen läuft immer in denselben
   drei Schritten ab: Du installierst sie, bindest sie ins Projekt ein und benutzt sie dann. Beginne
   mit der Installation:

   ```bash
   npm install -D tailwindcss @tailwindcss/vite
   ```

   Mit der Option `-D` landet das Paket unter `devDependencies`, weil Tailwind seine Arbeit beim Bauen
   erledigt und keine Tailwind-Bibliothek an den Browser geschickt wird. Binde es anschließend an zwei
   Stellen ein. Ergänze in `vite.config.ts` die Zeile `import tailwindcss from '@tailwindcss/vite'` und
   ändere die Pluginliste zu `plugins: [vue(), tailwindcss()]`. Lege dann eine neue Datei
   `src/assets/main.css` an, die nur eine Zeile enthält: `@import 'tailwindcss';`.

   Mehr braucht Tailwind 4 nicht. Es gibt **keine** `tailwind.config.js`. Legt ein Tutorial, das du im
   Netz findest, eine an, wurde es für Version 3 geschrieben.

9. **Verbinde alles miteinander.** Ändere `src/main.ts` so, dass es die neue CSS-Datei anstelle der
   gelöschten `style.css` importiert, und kürze `src/App.vue` auf eine Überschrift. Beide Dateien findest
   du im Listing am Ende dieses Kapitels. Setze in `index.html` den `<title>` auf `Galactic Gradebook`,
   damit der Browser-Tab den Namen deiner App trägt.

10. **Lege das Repository an.** Ab jetzt endet jedes Kapitel mit einem Commit. So hast du immer einen
    funktionierenden Stand, zu dem du zurückkehren kannst, wenn ein Experiment schiefgeht:

    ```bash
    git init
    git add -A && git commit -m "chore: Vue project with Vite, TypeScript and Tailwind"
    ```

    Wirf vor diesem ersten Commit einen Blick in die `.gitignore`. Das Gerüst schließt `node_modules`
    und `dist` bereits aus, die sich beide jederzeit neu erzeugen lassen. Das ist wichtig, weil sich
    Dateien, die einmal in der Historie stehen, nur mühsam wieder entfernen lassen.

### Feinschliff

Viel zu polieren gibt es noch nicht, aber die Überschrift gibt dir schon einen ersten Eindruck von
Tailwind. Das `<h1>` in `App.vue` trägt `text-3xl font-bold text-slate-800`, und `<main>` trägt
`mx-auto max-w-3xl p-8`. Die Klassen dienen zugleich als Test. Erscheint die Überschrift im Browser groß
und dunkelgrau, funktioniert Tailwind. Ist sie klein und schwarz, fehlt entweder der CSS-Import oder das
Vite-Plugin. Was die Klassen bedeuten, liest du unter
[Styling mit Tailwind](../concepts/12-styling-tailwind.md#tailwind-grundlagen).

## Was noch vereinfacht ist

Dein Projekt ist absichtlich karg. Die Tabelle zeigt, was fehlt und wo es dazukommt.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Es gibt weder einen Formatter noch einen Linter. | Noch gibt es kaum Code zu prüfen. | [Kapitel 02](02-first-component.md) |
| Die Vue DevTools sind nicht installiert. | Die App hat noch keinen reaktiven Zustand, den man ansehen könnte. | [Kapitel 01](01-first-grades.md) |
| Es gibt keinen Import-Alias `@/`. | Alle Dateien liegen noch nah bei `App.vue`. | [Kapitel 04](04-seed-and-types.md) |
| Router, Pinia und Vitest fehlen. | Jedes kommt mit seinem ersten echten Einsatz. | [06](06-router-two-views.md), [08](08-auth-store.md), [19](19-tests-vitest.md) |

## Review

Bevor du weitermachst, prüfe, ob sich dein Projekt so verhält.

- [ ] `npm run dev` läuft im Container, und <http://localhost:5173> zeigt „Galactic Gradebook".
- [ ] <http://127.0.0.1:5173> antwortet **ebenfalls**. Wenn nicht, konkurrieren zwei
      Port-Weiterleitungen miteinander (siehe [Setup](../concepts/00-setup.md)).
- [ ] Die Überschrift ist groß und grau. Daran erkennst du, dass Tailwind funktioniert.
- [ ] Änderst du den Text in `App.vue` und speicherst, aktualisiert sich der Browser **ohne** Reload.
- [ ] `npm run type-check` und `npm run build` laufen ohne Fehler durch.
- [ ] Eine Datei, die du im Container anlegst, gehört auf dem Host deinem Benutzer (prüfe das mit
      `ls -l`).
- [ ] `lsof -nP -iTCP:5173 -sTCP:LISTEN` zeigt auf deinem Rechner genau **eine** Zeile.
- [ ] Du kannst erklären, warum das Gerüst im Container entsteht und warum das Skript mit `cp -n` statt
      mit `cp` kopiert.
- [ ] Du kannst sagen, was kaputtgeht, wenn `host: '0.0.0.0'` oder `usePolling` in `vite.config.ts` fehlt.
- [ ] Du kannst den Weg von `/` über `index.html` und `main.ts` zu `App.vue` nachzeichnen und sagen, warum
      es drei `tsconfig`-Dateien gibt und welche `vite.config.ts` prüft.

## Commit

Den Commit dieses Kapitels hast du schon in Schritt 10 gemacht. Es ist der erste in deiner Historie.

## Zum Nachlesen

- [Konzepte: Setup](../concepts/00-setup.md) erklärt, warum wir einen Container verwenden, warum
  `node_modules` in einem Volume liegt und warum Vite `host: '0.0.0.0'` und Polling braucht.
- [Konzepte: Projektanatomie und npm](../concepts/16-project-anatomy.md) erklärt, was jede Datei des
  Gerüsts tut, worin sich `dependencies` und `devDependencies` unterscheiden, wozu die Lockfile dient und
  wie Versionsbereiche funktionieren.
- [How-to: DevContainer nutzen](../how-to/use-the-dev-container.md) beschreibt Neubauen und Zurücksetzen.

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/00-scaffold/`](../../steps/00-scaffold/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 00
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/00-scaffold
```

**13 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json .... ★ neu
public/
  favicon.svg ........ ★ neu
src/
  assets/
    main.css ......... ★ neu
  App.vue ............ ★ neu
  main.ts ............ ★ neu
.gitignore ........... ★ neu
index.html ........... ★ neu
package-lock.json .... ★ neu  (generiert)
package.json ......... ★ neu
tsconfig.app.json .... ★ neu
tsconfig.json ........ ★ neu
tsconfig.node.json ... ★ neu
vite.config.ts ....... ★ neu
```

<details><summary><code>.vscode/extensions.json</code> — neu</summary>

```json
{
  "recommendations": ["Vue.volar"]
}
```

</details>

<details><summary><code>public/favicon.svg</code> — neu</summary>

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="46" fill="none" viewBox="0 0 48 46"><path fill="#863bff" d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" style="fill:#863bff;fill:color(display-p3 .5252 .23 1);fill-opacity:1"/><mask id="a" width="48" height="46" x="0" y="0" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#000" d="M25.842 44.938c-.664.844-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.183c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.498 0-3.579-1.842-3.579H1.133c-.92 0-1.456-1.04-.92-1.787L9.91.473c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.578 1.842 3.578h11.377c.943 0 1.473 1.088.89 1.832L25.843 44.94z" style="fill:#000;fill-opacity:1"/></mask><g mask="url(#a)"><g filter="url(#b)"><ellipse cx="5.508" cy="14.704" fill="#ede6ff" rx="5.508" ry="14.704" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -4.47 31.516)"/></g><g filter="url(#c)"><ellipse cx="10.399" cy="29.851" fill="#ede6ff" rx="10.399" ry="29.851" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -39.328 7.883)"/></g><g filter="url(#d)"><ellipse cx="5.508" cy="30.487" fill="#7e14ff" rx="5.508" ry="30.487" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -25.913 -14.639)scale(1 -1)"/></g><g filter="url(#e)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.814 -32.644 -3.334)scale(1 -1)"/></g><g filter="url(#f)"><ellipse cx="5.508" cy="30.599" fill="#7e14ff" rx="5.508" ry="30.599" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="matrix(.00324 1 1 -.00324 -34.34 30.47)"/></g><g filter="url(#g)"><ellipse cx="14.072" cy="22.078" fill="#ede6ff" rx="14.072" ry="22.078" style="fill:#ede6ff;fill:color(display-p3 .9275 .9033 1);fill-opacity:1" transform="rotate(93.35 24.506 48.493)scale(-1 1)"/></g><g filter="url(#h)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#i)"><ellipse cx="3.47" cy="21.501" fill="#7e14ff" rx="3.47" ry="21.501" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(89.009 28.708 47.59)scale(-1 1)"/></g><g filter="url(#j)"><ellipse cx=".387" cy="8.972" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(39.51 .387 8.972)"/></g><g filter="url(#k)"><ellipse cx="47.523" cy="-6.092" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 47.523 -6.092)"/></g><g filter="url(#l)"><ellipse cx="41.412" cy="6.333" fill="#47bfff" rx="5.971" ry="9.665" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 41.412 6.333)"/></g><g filter="url(#m)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#n)"><ellipse cx="-1.879" cy="38.332" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 -1.88 38.332)"/></g><g filter="url(#o)"><ellipse cx="35.651" cy="29.907" fill="#7e14ff" rx="4.407" ry="29.108" style="fill:#7e14ff;fill:color(display-p3 .4922 .0767 1);fill-opacity:1" transform="rotate(37.892 35.651 29.907)"/></g><g filter="url(#p)"><ellipse cx="38.418" cy="32.4" fill="#47bfff" rx="5.971" ry="15.297" style="fill:#47bfff;fill:color(display-p3 .2799 .748 1);fill-opacity:1" transform="rotate(37.892 38.418 32.4)"/></g></g><defs><filter id="b" width="60.045" height="41.654" x="-19.77" y="16.149" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="c" width="90.34" height="51.437" x="-54.613" y="-7.533" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="d" width="79.355" height="29.4" x="-49.64" y="2.03" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="e" width="79.579" height="29.4" x="-45.045" y="20.029" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="f" width="79.579" height="29.4" x="-43.513" y="21.178" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="g" width="74.749" height="58.852" x="15.756" y="-17.901" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="7.659"/></filter><filter id="h" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="i" width="61.377" height="25.362" x="23.548" y="2.284" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="j" width="56.045" height="63.649" x="-27.636" y="-22.853" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="k" width="54.814" height="64.646" x="20.116" y="-38.415" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="l" width="33.541" height="35.313" x="24.641" y="-11.323" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="m" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="n" width="54.814" height="64.646" x="-29.286" y="6.009" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="o" width="54.814" height="64.646" x="8.244" y="-2.416" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter><filter id="p" width="39.409" height="43.623" x="18.713" y="10.588" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_2002_17158" stdDeviation="4.596"/></filter></defs></svg>
```

</details>

<details><summary><code>src/assets/main.css</code> — neu</summary>

```css
@import 'tailwindcss';
```

</details>

<details><summary><code>src/App.vue</code> — neu</summary>

```vue
<script setup lang="ts">
// Empty for now. Chapter 01 fills it with the first grades.
</script>

<template>
  <main class="mx-auto max-w-3xl p-8">
    <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
    <p class="mt-2 text-slate-500">The project runs. Tailwind works.</p>
  </main>
</template>
```

</details>

<details><summary><code>src/main.ts</code> — neu</summary>

```ts
import './assets/main.css'

import { createApp } from 'vue'

import App from './App.vue'

createApp(App).mount('#app')
```

</details>

<details><summary><code>.gitignore</code> — neu</summary>

```gitignore
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
```

</details>

<details><summary><code>index.html</code> — neu</summary>

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Galactic Gradebook</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

</details>

<details><summary><code>package.json</code> — neu</summary>

```json
{
  "name": "my-gradebook",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "type-check": "vue-tsc --build"
  },
  "dependencies": {
    "vue": "^3.5.46"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@types/node": "^26.6.6",
    "@vitejs/plugin-vue": "^6.0.11",
    "@vue/tsconfig": "^0.9.1",
    "tailwindcss": "^4.3.5",
    "typescript": "~6.0.3",
    "vite": "^8.4.0",
    "vue-tsc": "^3.3.14"
  }
}
```

</details>

<details><summary><code>tsconfig.app.json</code> — neu</summary>

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

</details>

<details><summary><code>tsconfig.json</code> — neu</summary>

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

</details>

<details><summary><code>tsconfig.node.json</code> — neu</summary>

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
```

</details>

<details><summary><code>vite.config.ts</code> — neu</summary>

```ts
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    // Inside the container Vite has to listen on every interface. The default
    // 'localhost' binds to the loopback interface *of the container* only - the
    // dev server would be unreachable from your machine, port forwarding or not.
    host: '0.0.0.0',
    port: 5173,
    // Without strictPort Vite silently falls back to 5174 when 5173 is taken.
    // The dev container's port forwarding then points at nothing.
    strictPort: true,
    watch: {
      // No inotify events arrive through a bind mount from the host into the
      // container (Podman/Docker on macOS and Windows). Without polling Vite
      // NEVER notices a change: no hot reload, and even a hard reload keeps
      // serving the old version from its module graph.
      // Costs a little CPU - in return, save-and-see works.
      usePolling: true,
      interval: 300,
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
})
```

</details>

<!-- listing:end -->
