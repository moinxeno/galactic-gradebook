# Commands

## npm scripts

Run inside the project (or inside `reference/`). "From" is the chapter that adds the script.

<!-- facts: scripts -->
| Script | Does | From |
| --- | --- | --- |
| `dev` | dev server on port 5173 with hot reload | 00 |
| `build` | type check and production build into `dist/` | 00 |
| `build-only` | the production build without the type check | 20 |
| `preview` | serves `dist/` on port 4173 | 00 |
| `type-check` | `vue-tsc --build` | 00 |
| `lint` | runs the two linters below, **fixing** what they can | 02 |
| `lint:oxlint` | `oxlint . --fix` | 02 |
| `lint:eslint` | `eslint . --fix --cache` | 02 |
| `format` | Prettier over `src/` | 02 |
| `test:unit` | Vitest, one run | 19 |
| `test:watch` | Vitest in watch mode | 19 |

Call them with `npm run <script>`. Arguments go after `--`:

```bash
npm run test:unit -- grades
```

## Packages

| Command | Effect |
| --- | --- |
| `npm install <name>` | adds a runtime dependency |
| `npm install -D <name>` | adds a build or test tool (`devDependencies`) |
| `npm install` | installs what `package.json` asks for and updates the lockfile |
| `npm ci` | installs exactly what the lockfile says; for CI and the Containerfile |

## Repository scripts

Run from the root of the tutorial repository.

| Command | Effect |
| --- | --- |
| `scripts/try-step.sh <chapter> [script]` | copies a snapshot to `/tmp/steps/`, installs, runs a script (default `dev`); inside the dev container |
| `scripts/verify-steps.sh [chapter…\|reference]` | installs, type-checks, lints, tests and builds each snapshot, then runs both doc checks; starts its own Podman container |
| `scripts/compare.sh <chapter> [project] [--list\|--copy <file>]` | opens every file of your project that differs from the chapter's snapshot in VS Code's diff editor (yours left); `--list` only lists them, `--copy` copies one file from the snapshot; runs on the host |
| `node scripts/listings.mjs` | regenerates the code listings in the build chapters |
| `node scripts/listings.mjs --check` | fails if a listing is out of date |
| `node scripts/check-docs.mjs [--lang en\|de]` | fails if quoted code, tables of facts, paths or links no longer match |

## Dev container

| Command | Effect |
| --- | --- |
| `podman machine start` | starts the Podman VM |
| `npx @devcontainers/cli up --workspace-folder . --docker-path podman` | builds and starts the dev container without VS Code |
| `bash .devcontainer/post-create.sh` | repeats the first-start setup (scaffold if missing, `npm install`) |
| `podman info --format '{{.Host.Security.Rootless}}'` | is the machine rootless? |

## Production image

```bash
podman build -t my-gradebook -f Containerfile .
```

```bash
podman run --rm -p 8080:80 my-gradebook
```
