# Fundamentals — three lessons without Vue

Short hands-on lessons for the language, using the exercises in
[`tutorial/playground/`](../../playground/). Do them before the [build track](../build/README.md)
if JavaScript or TypeScript are new to you. If they are not, run the tests once: whatever stays
red is your reading list.

| Lesson | You practise | Time |
| --- | --- | --- |
| [1 — Arrays and objects](01-arrays-and-objects.md) | array methods, references, copies, optional values | 2–3 h |
| [2 — Functions and async](02-functions-and-async.md) | closures, `this`, promises, `async`/`await` | 2–3 h |
| [3 — Generics](03-generics.md) | type parameters, constraints, a generic class | 2–3 h |

## Setup, once

Open this repository in its dev container, then:

```bash
cd tutorial/playground
```

```bash
npm install
```

Every function in `exercises/` starts with `throw new Error('TODO: ...')`. Replace that with your
solution until the tests turn green.

| Command | Checks |
| --- | --- |
| `npm test` | your code in `exercises/` |
| `npm run test:watch` | the same, again on every save |
| `npm run test:solutions` | the reference solutions in `solutions/` |
| `npm run type-check` | the types of everything |

Look into `solutions/` only after you've tried something yourself: reading feels like
understanding, but it isn't.
