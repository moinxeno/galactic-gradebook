# 00 — Setup: dev container, Podman, project

> **Time:** about 30 minutes of reading · the hands-on part is [chapter 00](../build/00-scaffold.md)

## Goal

You understand why the project lives in a container, what every line of the template's
`devcontainer.json` and `post-create.sh` does, and why `vite.config.ts` needs
`host: '0.0.0.0'`. The steps themselves are in [chapter 00](../build/00-scaffold.md); this page
is the *why* behind them.

## Two repositories, not one

**Your project does not belong in this repository.** Put it next to it:

```
~/projects/nodejs/
  galactic-gradebook/     ← this repository (tutorial, snapshots, reference), read only
    tutorial/
    steps/
    reference/
  my-gradebook/           ← your rebuild, its own repository
```

The reason isn't tidiness: your rebuild should get its own git history, and you should be able
to throw it away and start over without touching this repository. The folder name matters a
little too: it becomes the package name, and `my-gradebook` matches the snapshots in `steps/`,
so a `diff` against them shows only real differences.

This repository has **one** dev container at the root serving both the reference and the
playground. Yours is one for a single project — the normal case, and slightly simpler.

## Why a container at all

Node projects pull in **platform-specific binaries** (esbuild, rollup, sharp …). An
`npm install` on a Mac drops `darwin-arm64` binaries that won't run on Linux. The container
turns that into a fixed, reproducible environment — the same argument that makes you
containerise build jobs. And you don't need Node on your machine at all.

## The configuration

The template in [`vorlagen/.devcontainer/`](../../vorlagen/.devcontainer/) is what
[chapter 00](../build/00-scaffold.md) copies into your project. Here it is piece by piece.

<!-- from: tutorial/vorlagen/.devcontainer/devcontainer.json -->
```jsonc
{
  "name": "Galactic Gradebook (my rebuild)",
  "image": "mcr.microsoft.com/devcontainers/typescript-node:24-bookworm",
```

The official dev container image brings Node, npm, git and a few conveniences. `24` is the
Node major version, `bookworm` the Debian base.

<!-- example -->
```jsonc
  // NOT present in this template
  "runArgs": ["--userns=keep-id"],
```

You'll find this line in almost every Podman guide: it makes sure that files you create inside
the container still belong to you on the host. **Whether you need it depends on how your
Podman machine runs.**

```bash
podman machine inspect podman-machine-default --format '{{.Rootful}}'
podman info --format '{{.Host.Security.Rootless}}'
```

| Machine | Meaning |
| --- | --- |
| **rootful** (`Rootful: true`) | There is no user-namespace mapping. `keep-id` is ignored and pointless. |
| **rootless** | Your UID is mapped to a subordinate UID. Without `keep-id` the files belong to a foreign UID — then you need it. |

Measured on a **rootful** machine, with and without the flag:

```
uid_map:  0  0  4294967295      ← identical in both cases
file created in the container as UID 1000  ->  on the host: uid 503
```

`0 0 4294967295` is the identity mapping — there is simply nothing to translate. Podman
ignores `keep-id` in this mode.

> Remember the reflex, not the result: a widespread recommendation can be entirely correct —
> for a different mode of operation. Two lines of `podman info` tell you whether it applies to
> you.

<!-- from: tutorial/vorlagen/.devcontainer/devcontainer.json -->
```jsonc
  "mounts": [
    "source=my-gradebook-node-modules,target=${containerWorkspaceFolder}/node_modules,type=volume"
  ],
```

**The most important line in the whole file.** The project folder is mounted from the host into
the container. If `node_modules` sat inside it, you'd have two problems:

**Speed.** A bind mount through the Podman VM is dramatically slower for many small files.
Measured in this very project, writing 3000 small files:

```
bind mount:    3059 ms
named volume:    86 ms      → 36× faster
```

`node_modules` has **over 10,000 files** here. Every `npm install` and every dev-server start
pays that surcharge.

**Binaries.** An install on the Mac drops `darwin-arm64` builds of esbuild and rollup that
don't run in the Linux container — and vice versa.

The named volume puts `node_modules` beside the mount: visible in the container, not on the
host.

<!-- example -->
```jsonc
  "postCreateCommand": "bash .devcontainer/post-create.sh",
```

Runs **once**, after the container has been built. The script fixes the owner of the freshly
created volume — a new volume belongs to `root`, and `npm install` would otherwise fail with
`EACCES` — scaffolds the project if there isn't one yet (next section), and installs the
dependencies.

There is deliberately **nothing** about **ports** in the template. That's not an oversight,
it's the lesson from a mistake.

There are three ways to reach a port inside the container:

| Way | Effect |
| --- | --- |
| write nothing | VS Code detects the listening process itself and forwards automatically |
| `"forwardPorts": [5173]` | the same, just announced explicitly |
| `"appPort": ["5173:5173"]` | becomes a real `podman run -p`, publishes the port for everyone |

**Pick exactly one.** If you combine `appPort` with VS Code's own forwarding, you end up with
two forwards on the same port: podman publishes it, and VS Code's forward then points at the
already-published port — at itself — and hangs.

> **The symptom is nasty:** `localhost:5173` **answers**, `127.0.0.1:5173` **hangs**. macOS
> resolves `localhost` to `::1` first and hits the intact IPv6 socket; only someone typing
> `127.0.0.1` lands on the broken IPv4 one. It looks as if the app works "sometimes".
>
> Diagnosis:
> ```bash
> lsof -nP -iTCP:5173 -sTCP:LISTEN
> ```
> Two lines — a `Code Helper` **and** `gvproxy` — are the proof. VS Code's forward survives the
> container and even closing the window; it hangs off the application process. Remove it in the
> **Ports** panel, or quit VS Code with `Cmd+Q`.

For the automatic forwarding to work at all, Vite has to listen on `0.0.0.0` — more on that in
a moment.

If you start the container through the **CLI** instead of VS Code there is no automatic
forwarding; then you do need `appPort` — and must not open the project in VS Code at the same
time.

<!-- example -->
```jsonc
  "remoteUser": "node",
  "customizations": { "vscode": { "extensions": [ ... ] } }
}
```

Don't work as `root`, and give VS Code inside the container the right extensions right away
(Volar for Vue, ESLint, Prettier, Tailwind IntelliSense, Vitest Explorer).

## The chicken-and-egg problem

No Node on your machine means: you can't run `npm create` there. But a dev container for a
Node project usually assumes the project already exists — its `postCreateCommand` runs
`npm install`, which needs a `package.json`. Without one, the container starts and you sit in an
empty folder.

`post-create.sh` resolves it by letting the container do the scaffolding on its first start:

| Step | Why it's done that way |
| --- | --- |
| `if [ ! -f package.json ]` | Only on the very first start. Afterwards the script just runs `npm install` — safe to repeat at any time. |
| `create-vite … --template vue-ts` | Vue 3 + Vite + TypeScript, **nothing else**. Router, Pinia, ESLint, Vitest come in the chapters that need them — see below. |
| `create-vite@9`, pinned major | Your scaffold has to match `steps/00-scaffold`. An unpinned `create-vite@latest` would one day produce different files, and nobody would know why the diff is noisy. |
| `--no-interactive --no-immediate` | No questions (there's no one to answer them in a `postCreateCommand`), and don't start the dev server afterwards — the script would never end. |
| scaffold into `/tmp`, then copy | create-vite refuses a non-empty folder, and yours already holds `.devcontainer/`, `vite.config.ts` and the `node_modules` mount point. |
| `cp -rn` | `-n`: never overwrite. The template's `vite.config.ts` with the container settings must win over the scaffold's plain one. |
| error message instead of a silent failure | Without network the scaffold fails. The script says how to rerun it: `bash .devcontainer/post-create.sh`. |

### Why create-vite and not create-vue

`npm create vue@latest` asks about Router, Pinia, Vitest, ESLint and Prettier and puts all of it
in on day one. That's convenient for someone who knows what each piece does, and confusing for
someone who doesn't: forty files, half of which you won't touch for weeks.

`create-vite` with `vue-ts` gives you the minimum. Each further tool arrives in the chapter
where it solves a problem you've just had — ESLint in chapter 02, the router in 06, Pinia in
08, Vitest in 19. You install each one yourself, so you know why it's there. The table in the
[build track README](../build/README.md) lists which chapter adds what.

## Pointing VS Code at Podman

Once, in your user settings (`settings.json`):

<!-- example -->
```json
"dev.containers.dockerPath": "podman"
```

Without it, *Reopen in Container* simply does nothing, or you get "Docker not found". Without VS
Code the CLI does the same job:

```bash
npx @devcontainers/cli up --workspace-folder . --docker-path podman
```

## Vite in a container

The template brings its own `vite.config.ts`, and `cp -n` keeps it. Next to the `vue()` plugin
it has exactly one addition — the `server` block:

<!-- from: reference/vite.config.ts -->
```ts
server: {
  host: '0.0.0.0',
  port: 5173,
  strictPort: true,
  watch: { usePolling: true, interval: 300 },
},
```

Every line has a reason:

- **`host: '0.0.0.0'`** — by default Vite listens on `localhost` only, and *inside the
  container* that is the container itself. Nothing would reach it from outside, port forwarding
  or not. `0.0.0.0` means "on all network interfaces".
- **`port: 5173`** — fixed, so you always have the same address in the browser.
- **`strictPort: true`** — without it Vite quietly falls back to 5174 when the port is taken.
  The forwarding then points at nothing, and you look for the fault in the wrong place.
- **`watch.usePolling`** — no inotify events arrive through a bind mount from host to
  container. Without polling Vite **never** notices file changes: hot reload doesn't fire, and
  even a hard reload keeps serving the old version out of the module graph. It costs some CPU,
  but it's the difference between "works" and "I don't understand why nothing changes".

Tailwind, the Vue DevTools and the `@` alias are added to the same file later — in chapters
00, 01 and 04.

## What the npm scripts do

After the scaffold there are three, and chapter 00 adds a fourth:

| Script | Meaning |
| --- | --- |
| `dev` | Dev server with hot reload. No build — Vite serves your files directly as ES modules, which is why it starts in milliseconds. |
| `build` | Type check plus production build into `dist/`. Only that belongs on a server. |
| `preview` | Serves `dist/` so you can check the production state locally. |
| `type-check` | `vue-tsc --build`, the TypeScript compiler that understands `.vue` files. Checks only, produces nothing. Added in chapter 00. |

`lint` and `format` follow in chapter 02, `test:unit` in chapter 19. What `package.json`,
the lockfile and `-D` mean is on [Project anatomy and npm](16-project-anatomy.md).

> **Not what you're used to**
> `npm run dev` does **not build**. The browser gets your source files almost unchanged; only
> what it requests is transformed. That's why it doesn't matter how large the project gets.

## Pitfalls

| Symptom | Cause |
| --- | --- |
| *Reopen in Container* does nothing | `dev.containers.dockerPath` not set to `podman` |
| `Cannot connect to Podman` | forgot `podman machine start` |
| Container is up, but the folder has no `package.json` | the scaffold failed (no network) — read the post-create output, then `bash .devcontainer/post-create.sh` |
| Files on the host don't belong to you | rootless machine without `--userns=keep-id` — check with `podman info --format '{{.Host.Security.Rootless}}'` |
| `EACCES` during `npm install` | volume still belongs to `root` — that's what `post-create.sh` is for |
| Browser can't reach 5173 | `host: '0.0.0.0'` missing — not even VS Code gets at `localhost` |
| `localhost:5173` works, `127.0.0.1:5173` hangs | two competing forwards — `appPort` alongside VS Code's own |
| Changes don't show up | `watch.usePolling` missing |
| `Cannot find module 'esbuild-linux-arm64'` | `node_modules` passed through from the host instead of a named volume |

## Self-check

- [ ] You can explain why the scaffold runs in the container and not on your machine
- [ ] You know why the script copies with `cp -n` and not `cp`
- [ ] <http://127.0.0.1:5173> answers **too** — otherwise you have two forwards
- [ ] `lsof -nP -iTCP:5173 -sTCP:LISTEN` shows exactly **one** line
- [ ] A file created in the container belongs to you on the host (`ls -l`)
- [ ] You can say what breaks if `host: '0.0.0.0'` or `usePolling` is missing

## In the reference

- [`tutorial/vorlagen/`](../../vorlagen/) — the template your project starts from
- [`steps/00-scaffold/`](../../../steps/00-scaffold/) — what the project looks like after chapter 00
- `.devcontainer/devcontainer.json`, `.devcontainer/post-create.sh` — the repository's own container (reference + playground)
