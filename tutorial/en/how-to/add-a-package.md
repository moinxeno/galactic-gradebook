# Add a package

**Goal:** add a dependency and wire it in, with a lockfile you can commit.

## Before you start

A clean working tree (`git status`), so the diff shows only what the package brought.

## Steps

1. Install it. A package that ships to the browser is a dependency; a tool that only runs while
   building or testing gets `-D`.

   ```bash
   npm install <name>
   ```

2. Look at what changed:

   ```bash
   git diff package.json
   ```

   ```bash
   git diff --stat package-lock.json
   ```

3. Wire it up. A Vite plugin goes into `plugins` in `vite.config.ts`; a Vue plugin into
   `app.use(…)` in `src/main.ts`.
4. Run the checks your project has by now:

   ```bash
   npm run type-check
   ```

   ```bash
   npm run build
   ```

5. Commit `package.json` and `package-lock.json` together with the code that uses the package.

To remove a package, use `npm uninstall <name>` and undo the wiring.

## If `npm install` stops with `ERESOLVE`

Two packages want incompatible versions of the same **peer dependency**.

1. Read the message: it names both sides and the version each wants.
2. Check whether a newer version of one side accepts the other's:

   ```bash
   npm view <name> peerDependencies
   ```

3. Install the versions that fit together, for example `npm install -D <name>@<major>`.
4. Don't reach for `--force` or `--legacy-peer-deps` unless you have checked that the combination
   really works: both only silence the message.

## Check

`npm ci` succeeds from a clean checkout, and `npm run build` is green.

## See also

- [Project anatomy and npm](../concepts/16-project-anatomy.md): dependencies, version ranges, the lockfile
- [Commands → Packages](../lookup/commands.md#packages)
