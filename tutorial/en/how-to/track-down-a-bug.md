# Track down a bug

**Goal:** get from a symptom to the line that causes it.

## Before you start

The dev server runs, and the browser's developer tools are open.

## Steps

1. Pick the row that matches what you see, and look there first:

   | Symptom | Look here first |
   | --- | --- |
   | Red overlay over the page | the overlay — it names file and line |
   | Blank page, no overlay | browser console (`Cmd+Option+I` → *Console*) |
   | Page renders, but a value is wrong | Vue DevTools → the component's state |
   | Value is right in the DevTools, wrong on screen | the template — a typo, a missing `.value` in the script |
   | Clicking does nothing | console for errors, then a breakpoint in the handler |
   | Navigation goes somewhere unexpected | Vue DevTools → *Router*, then a breakpoint in the guard |
   | `npm run type-check` fails | the first error, not the last — later ones are often follow-ups |

2. To stop in your code, open the `.vue` file in the browser's *Sources* tab with `Cmd+P` and set
   a breakpoint, or put `debugger` into the code and remove it afterwards.
3. Look the symptom up in [Troubleshooting](../lookup/troubleshooting.md).
4. Still stuck on a chapter? [Compare with a snapshot](compare-with-a-snapshot.md).

## Check

You can name the line and say why it produces the symptom, before you change it.

## See also

- [Debugging](../concepts/17-debugging.md): what each tool shows and why
