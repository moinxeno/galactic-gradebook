# Befehle

## npm-Skripte

Im Projekt (oder in `reference/`) ausführen. „Ab" ist das Kapitel, das das Skript ergänzt.

<!-- facts: scripts -->
| Skript | Tut | Ab |
| --- | --- | --- |
| `dev` | Dev-Server auf Port 5173 mit Hot Reload | 00 |
| `build` | Typprüfung und Produktions-Build nach `dist/` | 00 |
| `build-only` | der Produktions-Build ohne Typprüfung | 20 |
| `preview` | liefert `dist/` auf Port 4173 aus | 00 |
| `type-check` | `vue-tsc --build` | 00 |
| `lint` | die beiden Linter darunter, sie **beheben**, was sie können | 02 |
| `lint:oxlint` | `oxlint . --fix` | 02 |
| `lint:eslint` | `eslint . --fix --cache` | 02 |
| `format` | Prettier über `src/` | 02 |
| `test:unit` | Vitest, ein Durchlauf | 19 |
| `test:watch` | Vitest im Beobachtungsmodus | 19 |

Aufruf mit `npm run <script>`. Argumente kommen hinter `--`:

```bash
npm run test:unit -- grades
```

## Pakete

| Befehl | Wirkung |
| --- | --- |
| `npm install <name>` | ergänzt eine Laufzeitabhängigkeit |
| `npm install -D <name>` | ergänzt ein Build- oder Testwerkzeug (`devDependencies`) |
| `npm install` | installiert, was `package.json` verlangt, und aktualisiert das Lockfile |
| `npm ci` | installiert exakt, was im Lockfile steht; für CI und Containerfile |

## Skripte des Repos

Im Wurzelverzeichnis des Tutorial-Repos ausführen.

| Befehl | Wirkung |
| --- | --- |
| `scripts/try-step.sh <chapter> [script]` | kopiert einen Snapshot nach `/tmp/steps/`, installiert und startet ein Skript (Standard `dev`); im DevContainer |
| `scripts/verify-steps.sh [chapter…\|reference]` | installiert, typprüft, lintet, testet und baut jeden Snapshot, danach beide Doku-Prüfungen; startet seinen eigenen Podman-Container |
| `scripts/compare.sh <chapter> [project] [--list\|--copy <file>]` | öffnet jede Datei deines Projekts, die vom Snapshot des Kapitels abweicht, in VS Codes Diff-Editor (deine links); `--list` listet sie nur auf, `--copy` kopiert eine Datei aus dem Snapshot; läuft auf dem Host |
| `node scripts/listings.mjs` | erzeugt die Code-Listings in den Build-Kapiteln neu |
| `node scripts/listings.mjs --check` | schlägt fehl, wenn ein Listing veraltet ist |
| `node scripts/check-docs.mjs [--lang en\|de]` | schlägt fehl, wenn zitierter Code, Faktentabellen, Pfade oder Links nicht mehr passen |

## DevContainer

| Befehl | Wirkung |
| --- | --- |
| `podman machine start` | startet die Podman-VM |
| `npx @devcontainers/cli up --workspace-folder . --docker-path podman` | baut und startet den DevContainer ohne VS Code |
| `bash .devcontainer/post-create.sh` | wiederholt die Einrichtung des ersten Starts (Gerüst, falls es fehlt, und `npm install`) |
| `podman info --format '{{.Host.Security.Rootless}}'` | läuft die Maschine rootless? |

## Produktions-Image

```bash
podman build -t my-gradebook -f Containerfile .
```

```bash
podman run --rm -p 8080:80 my-gradebook
```
