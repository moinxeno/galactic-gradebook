# DevContainer nutzen

**Ziel:** den Container, in dem dein Projekt läuft, öffnen, neu bauen oder zurücksetzen.

## Bevor du anfängst

Podman mit laufender Maschine (`podman machine start`) und ein Projektordner mit der Vorlage
`.devcontainer/` aus `tutorial/vorlagen/`.

## Schritte

### In VS Code öffnen

1. Einmalig in deine User-Settings (`settings.json`):

   <!-- example -->
   ```json
   "dev.containers.dockerPath": "podman"
   ```

2. Den Ordner öffnen und **Reopen in Container** wählen.

### Ohne VS Code öffnen

```bash
npx @devcontainers/cli up --workspace-folder . --docker-path podman
```

### Die Einrichtung des ersten Starts wiederholen

Wenn Gerüst oder Installation fehlgeschlagen sind, etwa ohne Netz, führe im Container dies aus.
Es legt das Gerüst nur an, wenn es keine `package.json` gibt, und installiert dann:

```bash
bash .devcontainer/post-create.sh
```

### Nach Änderungen an `devcontainer.json` neu bauen

In VS Code **Dev Containers: Rebuild Container** wählen.

### `node_modules` zurücksetzen

`node_modules` liegt in einem benannten Volume, nicht in deinem Ordner. Um leer anzufangen,
schließe den Container, entferne Container und Volume und öffne den Ordner erneut.

1. Container und Volume finden. Der Volume-Name steht in `devcontainer.json` unter `mounts`.

   ```bash
   podman ps -a --filter volume=my-gradebook-node-modules
   ```

2. Den angezeigten Container über seine ID oder seinen Namen entfernen.
3. Das Volume entfernen:

   ```bash
   podman volume rm my-gradebook-node-modules
   ```

## Prüfen

Im Container liefert `npm run dev` die App unter <http://localhost:5173> aus, und eine
gespeicherte Änderung erscheint ohne Neustart.

## Siehe auch

- [Setup](../konzepte/00-setup.md): warum ein Container, warum ein Volume, warum keine Port-Einstellung
- [Fehlerbilder → DevContainer](../nachschlagen/fehlerbilder.md#devcontainer)
