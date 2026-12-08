# Lesson 2 — Functions and async

You will pass functions around, meet `this` where it bites, and run asynchronous work in parallel.

Read alongside: [Functions, modules, async](../concepts/02-js-advanced.md).

## Start

In `tutorial/playground/` ([setup](README.md#setup-once)):

```bash
npm run test:watch -- 03 04
```

## 1. Functions as values, closures, `this`

Open `uebungen/03-arrow-this.ts`.

- `machVerdoppler` returns a function. `zaehler` returns one that remembers a number between
  calls: that memory is a closure.
- The class `Kurs` is about `this`. A method passed on as a value loses it; an arrow function
  keeps the `this` of the place where it was written.

## 2. Promises

Open `uebungen/04-async.ts`.

- `warte` turns `setTimeout` into a promise; `spaeter` builds on it with `await`.
- `ladeAlle` has a test that measures time. With `await` inside a loop it stays red, because the
  requests then run one after another. Start them all, then wait with `Promise.all`.
- `ladeAlleTolerant` must survive a single failure: look at `Promise.allSettled`.
- `mitWiederholung` is the one place in this file where a loop with `await` is what you want:
  attempts have to happen one after another.

## Check

- [ ] `npm test -- 03 04` is green
- [ ] You can explain why `[1].map(this.format)` fails
- [ ] You can name the difference between `Promise.all` and `Promise.allSettled`
- [ ] You know why `await` inside a loop is usually a mistake, and when it isn't

Next: [Generics](03-generics.md).
