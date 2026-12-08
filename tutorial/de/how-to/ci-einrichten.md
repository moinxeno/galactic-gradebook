# CI einrichten

**Ziel:** Lint, Typprüfung, Tests und Build bei jedem Push und Pull Request ausführen.

## Bevor du anfängst

Dein Projekt ist ein eigenes Repo auf GitHub, mit committeter `package-lock.json`. Die Kapitel 19
und 20 sind erledigt, damit alle vier Skripte existieren.

## Schritte

1. `.github/workflows/ci.yml` im Wurzelverzeichnis deines Repos anlegen:

   <!-- from: reference/.github/workflows/ci.yml -->
   ```yaml
   name: CI
   on: [push, pull_request]

   jobs:
     check:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: '24'
             cache: npm
         - run: npm ci
         - run: npm run lint
         - run: git diff --exit-code
         - run: npm run type-check
         - run: npm run test:unit
         - run: npm run build
   ```

2. Die Datei committen und pushen.

## Prüfen

Der Tab **Actions** zeigt einen grünen Lauf. Beweise dann, dass die Pipeline etwas fängt: ändere
auf einem Branch ein `const`, das nie neu zugewiesen wird, in `let` und pushe. `lint` läuft mit
`--fix` und macht es rückgängig, also muss der Schritt `git diff --exit-code` fehlschlagen.
Formatierung allein lässt diesen Schritt nicht scheitern: `lint` führt Prettier nicht aus.

Auf einem anderen CI-System laufen dieselben Befehle in derselben Reihenfolge, die schnellsten
zuerst.

## Siehe auch

- [Build und Deployment](../konzepte/14-build-deployment.md): wofür eine Pipeline da ist
- [Befehle → npm-Skripte](../nachschlagen/befehle.md#npm-skripte)
