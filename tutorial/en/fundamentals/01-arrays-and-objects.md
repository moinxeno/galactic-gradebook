# Lesson 1 — Arrays and objects

You will work with lists through methods instead of loops, and change objects by copying them.
Both are what every `computed` and every template in the app does.

Read alongside: [JavaScript fundamentals](../concepts/01-js-fundamentals.md).

## Start

In `tutorial/playground/` ([setup](README.md#setup-once)):

```bash
npm run test:watch -- 01 02
```

Everything is red. That is the starting point.

## 1. Arrays

Open `uebungen/01-arrays.ts` and work from top to bottom. One rule: **no `for` loop**. Not out of
principle, but because in a Vue template you can only use the methods anyway.

- Start with `guteNoten` (`filter`) and `alsText` (`map`). Save, and watch two tests turn green.
- `summe` and `durchschnitt` need `reduce`. Give it a start value, and decide what an empty list
  should return before `NaN` decides for you.
- `nachDurchschnitt` has a test that checks the input is unchanged. `sort` changes the array it is
  called on, so copy first.
- `alleNoten` is a job for `flatMap`, not `map`.

## 2. Objects

Open `uebungen/02-objects.ts`.

- `mitEcts` must return a **copy**. Spread syntax does that: `{ ...fach, ects }`.
- `dozentName` and `dozentEmail` are about values that may be missing: `?.` and `??`. Use `??`
  rather than `||`, so that `0` and `''` survive.
- `gleichInhaltlich`: `===` compares references, not content.

## Check

- [ ] `npm test -- 01 02` is green
- [ ] You can explain why `nachDurchschnitt` needs a copy
- [ ] You can explain when `??` and when `||` is right
- [ ] You know why `{ ...subject }` doesn't protect a nested object such as `lecturer`
- [ ] You know why `filter` is the wrong tool for finding one element

Next: [Functions and async](02-functions-and-async.md).
