# Mit einem Snapshot vergleichen

**Ziel:** herausfinden, wo dein Projekt vom Stand nach einem Kapitel abweicht.

## Bevor du anfängst

Dein Projekt und daneben dieses Repo. Die Beispiele nehmen Kapitel 07 und ein Projekt unter
`~/projects/nodejs/my-gradebook`.

## Schritte

1. Im Wurzelverzeichnis des Tutorial-Repos:

   ```bash
   diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
   ```

2. Das Ergebnis lesen: Zeilen mit `-` sind deine, Zeilen mit `+` die des Snapshots. Für Kapitel 21
   vergleichst du stattdessen mit `reference`.
3. Unklar, welche Seite recht hat? Starte den Snapshot. Im DevContainer des Repos, bei gestopptem
   Dev-Server der Referenz:

   ```bash
   scripts/try-step.sh 07
   ```

4. Willst du vom Snapshot aus statt mit deinem Code weitermachen, kopierst du ihn über dein
   Projekt. Das überschreibt deine Dateien, also vorher committen:

   ```bash
   cp -R tutorial/steps/07-login-mock/. ~/projects/nodejs/my-gradebook/
   ```

## Prüfen

Der `diff` zeigt nur noch Unterschiede, die du behalten willst.

## Siehe auch

- [tutorial/steps/README.md](../../steps/README.md): ein Ordner je Kapitel
- [Befehle → Skripte des Repos](../lookup/commands.md#skripte-des-repos)
