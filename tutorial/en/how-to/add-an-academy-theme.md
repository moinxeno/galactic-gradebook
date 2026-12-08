# Add an academy theme

**Goal:** give an academy its own look, or change the one it has.

## Before you start

Chapter 18 is done, or you work in `reference/`. A theme is a block of CSS custom properties that
applies while `<html data-academy="…">` names that academy.

## Steps

1. Open `src/assets/main.css` and find the academy's block, `[data-academy='<id>']`.
2. Set the properties. Every theme defines the same set:

   | Property | Used for |
   | --- | --- |
   | `--color-brand-50` … `--color-brand-700` | the brand colour; `600` carries white text |
   | `--color-surface`, `--color-surface-2` | backgrounds |
   | `--color-line` | borders |
   | `--color-ink`, `--color-ink-soft` | text |
   | `--color-link` | link text on the surface |
   | `--color-ok`, `--color-warn` | status colours |
   | `--radius-card`, `--font-display`, `--tracking-display` | shape and typography |

3. A dark theme also belongs in the `color-scheme: dark` rule below the blocks, so scrollbars and
   form controls turn dark.
4. Replace the header picture `public/backgrounds/<id>.jpg` if you want another one.
5. Measure the contrast of links and status colours against the surface. At least 4.5:1; the
   snippet for the browser console is in
   [Styling and theming](../concepts/12-styling-tailwind.md#why---color-link-has-to-be-separate-from---color-brand-600).

## Adding a whole new academy

A theme alone doesn't create an academy. Extend `AcademyId` in `src/types/domain.ts` first. The
type check then points at the emblem mapping in `AcademyEmblem.vue`. The rest it can't know about:
`src/data/academies.ts`, an instructor, trainees and subjects in `src/data/`, the texts under
`academies.<id>` and `subjects.<id>` in **every** locale file, the CSS block, the header picture,
and the counts in `src/data/__tests__/academies.spec.ts`.

## Check

Choose the academy on the sign-in screen: surface, shape and type change, not only the accent
colour. Sign in and reload: no other palette flashes up.

## See also

- [Styling and theming](../concepts/12-styling-tailwind.md): tokens and the attribute
- [Troubleshooting → Styling](../lookup/troubleshooting.md#styling)
