# Mit einem Snapshot vergleichen

**Ziel:** herausfinden, wo dein Projekt vom Stand nach einem Kapitel abweicht.

## Bevor du anfängst

Dein Projekt und daneben dieses Repo. Die Beispiele nehmen Kapitel 07 und ein Projekt unter
`~/projects/nodejs/my-gradebook`. Liegt dein Projekt woanders, gib den Ordner als zweites Argument an
(`scripts/compare.sh 07 ~/code/my-app`) oder setze `MY_GRADEBOOK`.

Für die Editor-Ansicht brauchst du den Befehl `code` von VS Code im `PATH` (in VS Code: *Shell
Command: Install 'code' command in PATH*).

## Schritte

1. Öffne im Wurzelverzeichnis des Tutorial-Repos jede abweichende Datei in VS Codes Diff-Editor:

   ```bash
   scripts/compare.sh 07
   ```

   Deine Datei steht links, der Snapshot rechts. Grün rechts fehlt dir noch, rot links hast du zu
   viel. Für Kapitel 21 ist der Snapshot `reference/` (`scripts/compare.sh 21`).

2. Du willst nur die Liste der Dateien? Hänge `--list` an:

   ```bash
   scripts/compare.sh 07 --list
   ```

3. Lieber im Terminal? Ein einfaches `diff` zeigt dieselben Unterschiede. Zeilen mit `-` sind deine,
   Zeilen mit `+` die des Snapshots:

   ```bash
   diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
   ```

4. Unklar, welche Seite recht hat? Starte den Snapshot. Im DevContainer des Repos, bei gestopptem
   Dev-Server der Referenz:

   ```bash
   scripts/try-step.sh 07
   ```

5. Kommst du bei einer Datei gar nicht weiter? Kopiere nur diese Datei aus dem Snapshot in dein
   Projekt. Das überschreibt deine Fassung der Datei, also vorher committen:

   ```bash
   scripts/compare.sh 07 --copy src/App.vue
   ```

6. Willst du vom Snapshot aus statt mit deinem Code weitermachen, kopierst du ihn ganz über dein
   Projekt. Das überschreibt deine Dateien, also vorher committen:

   ```bash
   cp -R tutorial/steps/07-login-mock/. ~/projects/nodejs/my-gradebook/
   ```

## Prüfen

`scripts/compare.sh 07` meldet „No differences“ oder zeigt nur Unterschiede, die du behalten willst.

## Siehe auch

- [tutorial/steps/README.md](../../steps/README.md): ein Ordner je Kapitel
- [Befehle → Skripte des Repos](../lookup/commands.md#skripte-des-repos)
