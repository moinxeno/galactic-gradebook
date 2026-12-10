# Compare with a snapshot

**Goal:** find where your project differs from the state after a chapter.

## Before you start

Your project, and this repository next to it. The examples use chapter 07 and a project at
`~/projects/nodejs/my-gradebook`.

## Steps

1. From the root of the tutorial repository:

   ```bash
   diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/07-login-mock
   ```

2. Read the result: lines with `-` are yours, lines with `+` are the snapshot's. For chapter 21
   compare with `reference` instead.
3. Not sure which side is right? Run the snapshot. Inside the repository's dev container, with the
   reference dev server stopped:

   ```bash
   scripts/try-step.sh 07
   ```

4. To continue from the snapshot rather than from your own code, copy it over your project. This
   overwrites your files, so commit first:

   ```bash
   cp -R tutorial/steps/07-login-mock/. ~/projects/nodejs/my-gradebook/
   ```

## Check

The `diff` shows only differences you chose to keep.

## See also

- [tutorial/steps/README.md](../../steps/README.md): one folder per chapter
- [Commands → Repository scripts](../lookup/commands.md#repository-scripts)
