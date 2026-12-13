# Lesson 1 — Arrays and objects

You will work with lists through methods instead of loops, and change objects by copying them.
Both are what every `computed` and every template in the app does.

Read alongside: [JavaScript fundamentals](../concepts/01-js-fundamentals.md). To look things up:
[Cheat sheet → Arrays](../lookup/cheatsheet.md#arrays) and
[Cheat sheet → Objects](../lookup/cheatsheet.md#objects).

## Start

In `tutorial/playground/` ([setup](README.md#setup-once)):

```bash
npm run test:watch -- 01 02
```

Everything is red. That is the starting point.

## 1. Arrays

Open `exercises/01-arrays.ts` and work from top to bottom. One rule: **no `for` loop**. Not out of
principle, but because in a Vue template you can only use the methods anyway.

- Start with `goodGrades` (`filter`) and `asText` (`map`). Save, and watch two tests turn green.
- `sum` and `average` need `reduce`. Give it a start value, and decide what an empty list
  should return before `NaN` decides for you.
- `sortByAverage` has a test that checks the input is unchanged. `sort` changes the array it is
  called on, so copy first.
- `allGrades` is a job for `flatMap`, not `map`.

## 2. Objects

Open `exercises/02-objects.ts`.

- `withEcts` must return a **copy**. Spread syntax does that: `{ ...subject, ects }`.
- `lecturerName` and `lecturerEmail` are about values that may be missing: `?.` and `??`. Use `??`
  rather than `||`, so that `0` and `''` survive.
- `sameContent`: `===` compares references, not content.

## Check

- [ ] `npm test -- 01 02` is green
- [ ] You can explain why `sortByAverage` needs a copy
- [ ] You can explain when `??` and when `||` is right
- [ ] You know why `{ ...subject }` doesn't protect a nested object such as `lecturer`
- [ ] You know why `filter` is the wrong tool for finding one element

Next: [Functions and async](02-functions-and-async.md).
