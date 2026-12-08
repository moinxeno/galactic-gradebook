# Paket hinzufügen

**Ziel:** eine Abhängigkeit ergänzen und einhängen, mit einem Lockfile, das du committen kannst.

## Bevor du anfängst

Ein sauberer Arbeitsstand (`git status`), damit der Diff nur zeigt, was das Paket mitgebracht hat.

## Schritte

1. Installieren. Ein Paket, das an den Browser ausgeliefert wird, ist eine Abhängigkeit; ein
   Werkzeug, das nur beim Bauen oder Testen läuft, bekommt `-D`.

   ```bash
   npm install <name>
   ```

2. Ansehen, was sich geändert hat:

   ```bash
   git diff package.json
   ```

   ```bash
   git diff --stat package-lock.json
   ```

3. Einhängen. Ein Vite-Plugin gehört in `plugins` in `vite.config.ts`, ein Vue-Plugin in
   `app.use(…)` in `src/main.ts`.
4. Die Prüfungen ausführen, die dein Projekt inzwischen hat:

   ```bash
   npm run type-check
   ```

   ```bash
   npm run build
   ```

5. `package.json` und `package-lock.json` zusammen mit dem Code committen, der das Paket nutzt.

Entfernen geht mit `npm uninstall <name>`; danach das Einhängen rückgängig machen.

## Wenn `npm install` mit `ERESOLVE` abbricht

Zwei Pakete verlangen unverträgliche Versionen derselben **Peer Dependency**.

1. Die Meldung lesen: sie nennt beide Seiten und die jeweils gewünschte Version.
2. Prüfen, ob eine neuere Version der einen Seite die der anderen akzeptiert:

   ```bash
   npm view <name> peerDependencies
   ```

3. Die Versionen installieren, die zusammenpassen, etwa `npm install -D <name>@<major>`.
4. Nicht zu `--force` oder `--legacy-peer-deps` greifen, solange du nicht geprüft hast, dass die
   Kombination wirklich läuft: beides bringt nur die Meldung zum Schweigen.

## Prüfen

`npm ci` läuft aus einem sauberen Checkout durch, und `npm run build` ist grün.

## Siehe auch

- [Projektanatomie und npm](../konzepte/16-projektanatomie.md): Abhängigkeiten, Versionsbereiche, Lockfile
- [Befehle → Pakete](../nachschlagen/befehle.md#pakete)
