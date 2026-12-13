# Compare with a snapshot

**Goal:** find where your project differs from the state after a chapter.

## Before you start

Your project, and this repository next to it. The examples use chapter 07 and a project at
`~/projects/nodejs/my-gradebook`. If your project lives somewhere else, pass the folder as a second
argument (`scripts/compare.sh 07 ~/code/my-app`) or set `MY_GRADEBOOK`.

For the editor view you need VS Code's `code` command in your `PATH` (in VS Code: *Shell Command:
Install 'code' command in PATH*).

## Steps

1. From the root of the tutorial repository, open every file that differs in VS Code's diff editor:

   ```bash
   scripts/compare.sh 07
   ```

   Yours is on the left, the snapshot on the right. Green on the right is what you are missing, red
   on the left is what you have extra. For chapter 21 the snapshot is `reference/`
   (`scripts/compare.sh 21`).

2. Only want the list of files? Add `--list`:

   ```bash
   scripts/compare.sh 07 --list
   ```

3. Prefer the terminal? A plain `diff` shows the same differences. Lines with `-` are yours, lines
   with `+` are the snapshot's:

   ```bash
   diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
   ```

4. Not sure which side is right? Run the snapshot. Inside the repository's dev container, with the
   reference dev server stopped:

   ```bash
   scripts/try-step.sh 07
   ```

5. Completely stuck on one file? Copy just that file from the snapshot into your project. It
   overwrites your version of the file, so commit first:

   ```bash
   scripts/compare.sh 07 --copy src/App.vue
   ```

6. To continue from the snapshot rather than from your own code, copy all of it over your project.
   This overwrites your files, so commit first:

   ```bash
   cp -R tutorial/steps/07-login-mock/. ~/projects/nodejs/my-gradebook/
   ```

## Check

`scripts/compare.sh 07` reports "No differences", or shows only differences you chose to keep.

## See also

- [tutorial/steps/README.md](../../steps/README.md): one folder per chapter
- [Commands → Repository scripts](../lookup/commands.md#repository-scripts)
