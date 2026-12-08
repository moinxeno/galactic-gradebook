# Set up CI

**Goal:** run lint, type check, tests and build on every push and pull request.

## Before you start

Your project is a repository of its own on GitHub, with `package-lock.json` committed. Chapters
19 and 20 are done, so all four scripts exist.

## Steps

1. Create `.github/workflows/ci.yml` at the root of your repository:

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

2. Commit and push the file.

## Check

The **Actions** tab shows a green run. Then prove that the pipeline catches something: on a branch,
change a `const` that is never reassigned to `let` and push. `lint` runs with `--fix` and turns it
back, so the `git diff --exit-code` step must fail. Formatting alone does not fail this step:
`lint` doesn't run Prettier.

On another CI system, run the same commands in the same order, fastest first.

## See also

- [Build and deployment](../concepts/14-build-deployment.md): what a pipeline is for
- [Commands → npm scripts](../lookup/commands.md#npm-scripts)
