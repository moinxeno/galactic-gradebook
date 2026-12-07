# Snapshots — the project after every chapter

Each folder here is the **complete, runnable project** at the end of one build chapter. They
exist so you can compare your own code with a known-good state — and so you can pick up the
tutorial at any chapter.

| Chapter | Snapshot |
| --- | --- |
| [00 — Scaffold](../tutorial/en/build/00-scaffold.md) | [`00-scaffold/`](00-scaffold/) |
| [01 — First grades](../tutorial/en/build/01-first-grades.md) | [`01-first-grades/`](01-first-grades/) |
| [02 — First component](../tutorial/en/build/02-first-component.md) | [`02-first-component/`](02-first-component/) |
| [03 — Raw input](../tutorial/en/build/03-raw-input.md) | [`03-raw-input/`](03-raw-input/) |
| [04 — Seed and types](../tutorial/en/build/04-seed-and-types.md) | [`04-seed-and-types/`](04-seed-and-types/) |
| [05 — Subject list](../tutorial/en/build/05-subject-list.md) | [`05-subject-list/`](05-subject-list/) |
| [06 — Router, two views](../tutorial/en/build/06-router-two-views.md) | [`06-router-two-views/`](06-router-two-views/) |
| [07 — Login mock](../tutorial/en/build/07-login-mock.md) | [`07-login-mock/`](07-login-mock/) |
| [08 — Auth store](../tutorial/en/build/08-auth-store.md) | [`08-auth-store/`](08-auth-store/) |
| [09 — Guards](../tutorial/en/build/09-router-guards.md) | [`09-router-guards/`](09-router-guards/) |
| [10 — Grades store and draft](../tutorial/en/build/10-grades-store-and-draft.md) | [`10-grades-store-and-draft/`](10-grades-store-and-draft/) |
| [11 — GradeInput](../tutorial/en/build/11-grade-input.md) | [`11-grade-input/`](11-grade-input/) |
| [12 — localStorage](../tutorial/en/build/12-localstorage-composable.md) | [`12-localstorage-composable/`](12-localstorage-composable/) |
| [13 — Trainee dashboard](../tutorial/en/build/13-trainee-dashboard.md) | [`13-trainee-dashboard/`](13-trainee-dashboard/) |
| [14 — Cohort comparison](../tutorial/en/build/14-cohort-comparison-chart.md) | [`14-cohort-comparison-chart/`](14-cohort-comparison-chart/) |
| [15 — Four academies](../tutorial/en/build/15-four-academies.md) | [`15-four-academies/`](15-four-academies/) |
| [16 — Base components](../tutorial/en/build/16-base-components.md) | [`16-base-components/`](16-base-components/) |
| [17 — Tailwind layout](../tutorial/en/build/17-tailwind-layout.md) | [`17-tailwind-layout/`](17-tailwind-layout/) |
| [18 — Academy themes](../tutorial/en/build/18-academy-themes.md) | [`18-academy-themes/`](18-academy-themes/) |
| [19 — Tests](../tutorial/en/build/19-tests-vitest.md) | [`19-tests-vitest/`](19-tests-vitest/) |
| [20 — Build and deployment](../tutorial/en/build/20-build-deployment.md) | [`20-build-deployment/`](20-build-deployment/) |
| [21 — i18n](../tutorial/en/build/21-i18n.md) | [`../reference/`](../reference/) — the finished app |

Every snapshot carries its own `package-lock.json`, so `npm ci` installs exactly the versions
the chapter was written against. The package name is always `my-gradebook`, the same as the
project folder the tutorial recommends.

## Compare your project with a snapshot

From the root of this repository:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook steps/07-login-mock
```

Lines starting with `-` are yours, lines with `+` are the snapshot's. The same command is at
the end of every chapter, in the section **Code at the end of this chapter**, together with the
full text of every file that chapter touched.

## Run a snapshot

Inside the repository's dev container:

```bash
scripts/try-step.sh 07          # dev server on port 5173
scripts/try-step.sh 07 build    # or any other npm script
```

The script copies the snapshot to `/tmp/steps/` first and installs there, so the repository
stays untouched and your edits in the copy are throwaway. Stop the reference dev server first —
both want port 5173.

## Start from a snapshot

To skip ahead, copy a snapshot as the starting point of your own project:

```bash
cp -R steps/07-login-mock/. ~/projects/nodejs/my-gradebook/
```

Then add the dev container template from `tutorial/vorlagen/` if your folder doesn't have it
yet, and continue with the next chapter.

## For maintainers

- Snapshots are **not** under `reference/`: Node would otherwise resolve packages from
  `reference/node_modules`, and the reference's lint and type check would pick them up.
- `scripts/verify-steps.sh` checks that every snapshot (and `reference/`) installs,
  type-checks, lints without changing a file, passes its tests and builds.
- `node scripts/listings.mjs` regenerates the listings in the chapters from these folders;
  `--check` fails when one is out of date. Change a snapshot → regenerate → commit both.
- A change in chapter N usually has to be carried forward into every later snapshot and into
  `reference/`.
