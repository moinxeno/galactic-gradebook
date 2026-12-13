# Lesson 3 — Generics

You will write functions and a class that work with many types and still know which one they have.

Read alongside: [TypeScript](../concepts/03-typescript.md). To look things up:
[Cheat sheet → TypeScript](../lookup/cheatsheet.md#typescript).

## Start

In `tutorial/playground/` ([setup](README.md#setup-once)):

```bash
npm run test:watch -- 05
```

The tests don't check types. Run the type check as well, whenever you finish a function:

```bash
npm run type-check
```

## 1. Generic functions

Open `exercises/05-generics.ts`.

- `first<T>` returns what the list holds: for strings, `string | undefined`.
- `groupBy` has two type parameters. The constraint on the second says what may be a key.
- `onlyFields` uses `K extends keyof T`, so a misspelled field name is a compile error. Try one.

## 2. A generic class

`Registry<T extends WithId>` is the class that holds the master data in the app as `Collection<T>`;
here you build it once yourself. The constraint is the reason you may read `entry.id` at all.

Two habits to keep out of it: `any` as a quick fix (use `unknown` and narrow), and `as` where a
type guard belongs.

## Check

- [ ] `npm test` is green for all five files, and `npm run type-check` finishes without errors
- [ ] You can explain what `T extends WithId` is needed for
- [ ] You can explain why a `map<R>` method needs a second type parameter
- [ ] You can name the difference between `#field` and `private field`
- [ ] You know when `satisfies` is better than a type annotation with `:`

Next: the [build track](../build/README.md).
