# Chapter 18 — Four looks, one attribute

> **Time:** about 1.5–2 h
> **Concepts:** [Styling and theming](../concepts/12-styling-tailwind.md)

## Where you stand

You have one palette, tokens with meaningful names and a tidy layout. The Jedi and the Sith, however,
look exactly the same.

## What's new

You add four themes. Switching between them happens through **one** attribute on the `<html>` element,
and no component needs to know which academy it is currently drawing.

```mermaid
flowchart LR
  Theme["composables/useAcademyTheme.ts"] -->|sets| Attr["&lt;html data-academy='sith'&gt;"]
  Attr -->|selector| Vars["--color-brand-600: …<br/>--color-surface: …"]
  Vars -->|"var()"| Util[".bg-brand-600 { background: var(--color-brand-600) }"]
  Util --> UI["every component, unchanged"]
```

## The observation everything rests on

Tailwind writes its utilities as a **reference** to a variable and not as a fixed value:

<!-- example -->
```css
.bg-brand-600 { background-color: var(--color-brand-600) }
```

It is therefore enough to give the custom property a new value under a different selector, and every use
of it on the page changes colour.

## The path

> **If something doesn't match.** Save and look at the browser after each step. If your page
> differs from what the text promises, run `scripts/compare.sh 18` in the tutorial repository: it
> opens each file that differs next to the snapshot, yours on the left. Only if you're completely
> stuck, copy a single file with `scripts/compare.sh 18 --copy src/App.vue`. More in
> [Compare with a snapshot](../how-to/compare-with-a-snapshot.md).

1. **Add four blocks to `main.css`,** one for each academy, in the form
   `[data-academy='jedi'] { --color-brand-600: …; … }`. All four must define **the same** properties,
   so that no theme accidentally inherits a value from another. Steps 2 and 3 describe what goes into these blocks. In `src/assets/main.css`:

   **✎ `src/assets/main.css`** — changed
   <!-- from: tutorial/steps/18-academy-themes/src/assets/main.css -->
   ```css
   @import 'tailwindcss';

   /*
     Tailwind 4 is configured CSS-first: no tailwind.config.js any more.
     Everything inside @theme becomes CSS custom properties AND utility classes,
     i.e. --color-grade-1 automatically produces bg-grade-1, text-grade-1, ...

     What the theming further down relies on: Tailwind outputs its utilities as
     a reference, not as a baked-in value -

         .bg-brand-600 { background-color: var(--color-brand-600) }

     So redefining the custom property under a selector is enough to recolor
     every use on the page.
   */
   @theme {
     /* Neutral defaults - they apply wherever no academy is set. */
     --color-brand-50: oklch(0.97 0.01 250);
     --color-brand-100: oklch(0.93 0.02 250);
     --color-brand-500: oklch(0.6 0.1 250);
     --color-brand-600: oklch(0.52 0.1 250);
     --color-brand-700: oklch(0.44 0.09 250);

     /* Surfaces and text. Overridden per academy. */
   …
     --color-ink: oklch(0.25 0.02 250);
     --color-ink-soft: oklch(0.52 0.02 250);

     /*
       Link and status colors kept apart from --color-brand-*.
       Reason: brand-600 has to carry WHITE text (buttons) and at the same time
       stay readable as a text color on the surface. One value can't do both.
       On the dark academies these tokens sit considerably lighter.
     */
   …
     /* Shape and type belong to the identity just as much as color does. */
     --radius-card: 0.75rem;
     --font-display: ui-sans-serif, system-ui, sans-serif;
     --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;

     /* How widely headings are letter-spaced - clearly so for the Empire. */
     --tracking-display: 0em;
   }

   /* ===================================================================
      The four academies.

      Each one redefines the same properties. They differ on several levels
      at once, on purpose - color alone isn't enough to tell the Empire and
      the Sith apart.
      =================================================================== */

   /* --- Jedi: light, teal, soft. Calm and open. ----------------------- */
   [data-academy='jedi'] {
     --color-brand-50: oklch(0.96 0.03 195);
     --color-brand-100: oklch(0.91 0.06 195);
     --color-brand-500: oklch(0.66 0.12 195);
     --color-brand-600: oklch(0.57 0.12 195);
     --color-brand-700: oklch(0.47 0.1 195);

     --color-surface: oklch(0.99 0.005 195);
     --color-surface-2: oklch(0.96 0.012 195);
     --color-line: oklch(0.88 0.02 195);
     --color-ink: oklch(0.26 0.03 220);
     --color-ink-soft: oklch(0.52 0.025 210);

     --color-link: oklch(0.5 0.12 200);
     --color-ok: oklch(0.45 0.13 155);
     --color-warn: oklch(0.5 0.12 70);

     --radius-card: 1rem;
     --font-display: ui-sans-serif, system-ui, sans-serif;
     --tracking-display: -0.015em;
   }

   /* --- Sith: deep black, crimson into purple, serif. Occult, glowing. -- */
   [data-academy='sith'] {
     --color-brand-50: oklch(0.32 0.09 12);
     --color-brand-100: oklch(0.38 0.13 12);
     --color-brand-500: oklch(0.55 0.21 12);
     --color-brand-600: oklch(0.48 0.22 10);
     --color-brand-700: oklch(0.4 0.2 8);

     /* Almost black with a tinge of red - NOT the Empire's steel grey. */
     --color-surface: oklch(0.16 0.018 15);
     --color-surface-2: oklch(0.21 0.025 15);
     --color-line: oklch(0.31 0.045 12);
     --color-ink: oklch(0.94 0.012 20);
     --color-ink-soft: oklch(0.68 0.03 15);

     /* Much lighter than brand-600: on an almost black background, text has
        to reach at least 4.5:1. Measured, not guessed. */
     --color-link: oklch(0.74 0.16 18);
     --color-ok: oklch(0.78 0.15 158);
     --color-warn: oklch(0.83 0.13 80);

     --radius-card: 0.125rem;
     --font-display: ui-serif, Georgia, 'Times New Roman', serif;
     --tracking-display: 0.01em;
   }

   /* --- Empire: cold steel grey, signal red, radius 0, capitals. ------- */
   [data-academy='empire'] {
     --color-brand-50: oklch(0.36 0.02 250);
     --color-brand-100: oklch(0.44 0.03 250);
     --color-brand-500: oklch(0.58 0.21 27);
     --color-brand-600: oklch(0.52 0.23 27);
     --color-brand-700: oklch(0.44 0.21 27);

     /* Neutral grey without any red - the contrast to Korriban. */
     --color-surface: oklch(0.22 0.004 250);
     --color-surface-2: oklch(0.28 0.005 250);
     --color-line: oklch(0.4 0.008 250);
     --color-ink: oklch(0.95 0.002 250);
     --color-ink-soft: oklch(0.7 0.006 250);

     --color-link: oklch(0.76 0.15 30);
     --color-ok: oklch(0.78 0.15 158);
     --color-warn: oklch(0.83 0.13 80);

     --radius-card: 0;
     --font-display: ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, monospace;
     --tracking-display: 0.12em;
   }

   /* --- Rebels: warm, orange and sand, medium rounding. --------------- */
   [data-academy='rebels'] {
     --color-brand-50: oklch(0.96 0.035 65);
     --color-brand-100: oklch(0.9 0.07 65);
     --color-brand-500: oklch(0.7 0.17 55);
     --color-brand-600: oklch(0.62 0.18 50);
     --color-brand-700: oklch(0.52 0.16 45);

     --color-surface: oklch(0.98 0.012 75);
     --color-surface-2: oklch(0.95 0.025 75);
     --color-line: oklch(0.87 0.035 70);
     --color-ink: oklch(0.28 0.035 55);
     --color-ink-soft: oklch(0.5 0.04 60);

     --color-link: oklch(0.5 0.16 45);
     --color-ok: oklch(0.45 0.13 155);
     --color-warn: oklch(0.5 0.12 70);

     --radius-card: 0.5rem;
     --font-display: ui-sans-serif, system-ui, sans-serif;
     --tracking-display: 0.005em;
   }

   /* Sith and Empire bring their own darkness. color-scheme tells the browser,
      so scrollbars and native form controls turn dark too. */
   html {
     color-scheme: light;
   }
   html[data-academy='sith'],
   html[data-academy='empire'] {
     color-scheme: dark;
   }
   …
     font-family: var(--font-sans);
     -webkit-font-smoothing: antialiased;
   }

   /* Headings carry the academy's typeface. */
   h1,
   h2 {
     font-family: var(--font-display);
     letter-spacing: var(--tracking-display);
   }

   /* The Empire writes in capitals. Only there. */
   [data-academy='empire'] h1,
   [data-academy='empire'] h2 {
     text-transform: uppercase;
   }
   ```

2. **Distinguish the themes on several levels.** Colour alone does not separate the Empire from the Sith,
   because both are dark. Vary the corner radius (`--radius-card`), the typeface (`--font-display`) and
   the letter spacing (`--tracking-display`) as well. A design is more than a colour.

3. **Do not forget `color-scheme`.** For the dark academies, add `color-scheme: dark`. Otherwise
   scrollbars and the browser's own form controls remain light.

4. **Create `composables/useAcademyTheme.ts`.** It contains a subtlety that is worth seeing once:

   Write the whole file `src/composables/useAcademyTheme.ts` now. Steps 5 and 6 explain its other two parts:

   **★ `src/composables/useAcademyTheme.ts`** — new file
   <!-- from: tutorial/steps/18-academy-themes/src/composables/useAcademyTheme.ts -->
   ```ts
   import { ref, watch, watchEffect } from 'vue'
   import { storeToRefs } from 'pinia'
   import { useAuthStore } from '@/stores/auth'
   import type { AcademyId } from '@/types/domain'

   /** What the page starts with while nobody is signed in. */
   const DEFAULT_ACADEMY: AcademyId = 'jedi'

   /**
    * The previewed academy - what applies without a sign-in.
    *
    * CAUTION, this is the key difference in this module: the `ref` sits
    * **outside** the function. So it exists exactly ONCE for the whole app, and
    * every caller shares the same value.
    *
    * A `ref` INSIDE a composable function (like in `useGradeStats`) creates a
    * fresh one on every call instead. Both are correct - you just have to know
    * which one you're writing.
    */
   const previewAcademyId = ref<AcademyId>(DEFAULT_ACADEMY)

   /** The academy choice on the sign-in screen. */
   export function useAcademyPreview() {
     return { previewAcademyId }
   }

   /**
    * Ties the look to the academy - the real one when signed in, the previewed
    * one otherwise.
    *
    * The entire switch is one attribute on the <html> element:
    *
    *   <html data-academy="sith">
    *
    * `assets/main.css` hangs four palettes off it that give the same CSS custom
    * properties different values. Because Tailwind outputs its utilities as
    * `var(--color-…)`, every `bg-brand-600` on the page changes - without a
    * single component knowing which academy it's rendering for.
    */
   export function useAcademyTheme(): void {
     const { academy } = storeToRefs(useAuthStore())

     // After signing in, remember the real academy as the preview. Otherwise
     // signing out would be a visual jump: someone signing out of Sith would land
     // back in the bright Jedi design.
     // `immediate`: after a reload the restored session is already there when this
     // runs. It never "changes", but it has to be remembered all the same.
     watch(
       academy,
       (value) => {
         if (value !== null) previewAcademyId.value = value.id
       },
       { immediate: true },
     )

     // watchEffect instead of watch: the dependencies are detected on the first
     // run, and that first run happens immediately - exactly what's needed here.
     watchEffect(() => {
       document.documentElement.dataset.academy = academy.value?.id ?? previewAcademyId.value
     })
   }
   ```

   The first part, with the `ref` outside the function, is the one to look at:

   **★ `src/composables/useAcademyTheme.ts`**
   <!-- from: tutorial/steps/18-academy-themes/src/composables/useAcademyTheme.ts -->
   ```ts
   // OUTSIDE the function: exists exactly ONCE for the whole app,
   // every caller shares the same value.
   const previewAcademyId = ref<AcademyId>(DEFAULT_ACADEMY)

   export function useAcademyPreview() {
     return { previewAcademyId }
   }
   ```

   This `ref` is declared **outside** the function, so it exists exactly once and is shared by everyone
   who calls `useAcademyPreview`. A `ref` declared **inside** a composable, as in `useGradeStats`, is
   created anew on every call. Both are correct; you only need to know which of the two you are writing.
   It is the same distinction as with the module-level `ref` in [chapter 07](07-login-mock.md).

5. **Set the attribute:**

   **★ `src/composables/useAcademyTheme.ts`**
   <!-- from: tutorial/steps/18-academy-themes/src/composables/useAcademyTheme.ts -->
   ```ts
   watchEffect(() => {
     document.documentElement.dataset.academy = academy.value?.id ?? previewAcademyId.value
   })
   ```

   We use `watchEffect` rather than `watch` here, because it runs immediately and finds out by itself
   which values it depends on. The function is called once in `App.vue`, so it applies to the whole app. In `src/App.vue`:

   **✎ `src/App.vue`** — changed
   <!-- from: tutorial/steps/18-academy-themes/src/App.vue -->
   ```vue
   <script setup lang="ts">
   import { RouterView } from 'vue-router'
   import AppNav from '@/components/AppNav.vue'
   import { useAcademyTheme } from '@/composables/useAcademyTheme'

   // Sets data-academy on <html> and with it switches the entire palette.
   // Called once here, it applies to the whole app.
   useAcademyTheme()
   </script>
   ```

   **Try it:** open the console of the browser DevTools and type `document.documentElement.dataset.academy = 'rebels'`. The whole page changes its look, because every colour is a token and every token is redefined for the attribute. Reload the page to undo it.

6. **Connect the preview on the sign-in screen.** The academy chosen on that screen, from
   [chapter 15](15-four-academies.md), becomes this shared `previewAcademyId`. Replace the local `ref` in
   `LoginView` with:

   <!-- example -->
   ```ts
   const { previewAcademyId: selectedAcademyId } = useAcademyPreview()
   ```

   The template keeps its `v-model="selectedAcademyId"`, and the page changes colour on its own. Change `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — changed
   <!-- from: tutorial/steps/18-academy-themes/src/views/LoginView.vue -->
   ```vue
   import { academies, accessEntriesFor } from '@/data/seed'
   import { useAuthStore } from '@/stores/auth'
   import { useGradesStore } from '@/stores/grades'
   import { homeRouteFor } from '@/router'
   import { useAcademyPreview } from '@/composables/useAcademyTheme'
   import BaseButton from '@/components/base/BaseButton.vue'
   import BaseCard from '@/components/base/BaseCard.vue'
   import BaseDialog from '@/components/base/BaseDialog.vue'
   import BaseInput from '@/components/base/BaseInput.vue'
   import AcademyEmblem from '@/components/AcademyEmblem.vue'
   …
   const username = ref('')
   const password = ref('')
   const accountsOpen = ref(false)

   // Shared state from the composable: the same choice that switches the theme.
   // That's why a v-model is enough here - the recoloring happens elsewhere.
   const { previewAcademyId: selectedAcademyId } = useAcademyPreview()
   …
       'All recorded assessments will be restored to their shipped state. Continue?',
     )
     if (confirmed) gradesStore.resetAll()
   }
   </script>

   <template>
     <div class="mx-auto max-w-3xl space-y-8">
       <div class="text-center">
         <h1 class="text-2xl font-semibold">Galactic Gradebook</h1>
         <p class="mt-1 text-sm text-ink-soft">Four academies, one sign-in</p>
       </div>

   …
       <fieldset>
         <legend class="mb-3 w-full text-center text-sm font-medium text-ink-soft">
           Choose an academy — the look switches right away
         </legend>

         <div class="grid gap-3 sm:grid-cols-2">
           <label
             v-for="academy in academies.all()"
             :key="academy.id"
             class="flex cursor-pointer items-start gap-3 rounded-card bg-surface p-4 transition-colors"
   …
               name="academy"
               :value="academy.id"
               class="sr-only"
             />
             <span
               class="mt-0.5 block h-8 w-8 shrink-0"
               :class="selectedAcademyId === academy.id ? 'text-link' : 'text-ink-soft'"
             >
               <AcademyEmblem :academy-id="academy.id" />
             </span>
             <span class="min-w-0">
               <span class="block font-medium">{{ academy.name }}</span>
               <span class="mt-0.5 block text-xs text-ink-soft italic">“{{ academy.motto }}”</span>
             </span>
           </label>
   ```

   There is also a detail that you only notice when you try it: after signing in, the signed-in academy
   has to be remembered as the preview. Otherwise signing out would cause a visual jump, and someone
   leaving the Sith academy would suddenly find themselves in the bright Jedi design. Add this watcher to
   `useAcademyTheme`:

   **★ `src/composables/useAcademyTheme.ts`**
   <!-- from: tutorial/steps/18-academy-themes/src/composables/useAcademyTheme.ts -->
   ```ts
   watch(
     academy,
     (value) => {
       if (value !== null) previewAcademyId.value = value.id
     },
     { immediate: true },
   )
   ```

   `immediate: true` matters after a reload. The restored session is there from the start, so `academy`
   never *changes*, and without the option it would never be remembered.

7. **Prevent a flash while the page loads.** Between the first time the browser paints the page and the
   moment Vue starts running, the page would briefly appear without a theme. The fix belongs in the HTML
   and not in JavaScript: `<html lang="en" data-academy="jedi">` in `index.html` chooses a palette before
   a single line of script has run (see
   [Styling and theming](../concepts/12-styling-tailwind.md#the-flash-on-load)). Someone signed in as
   Sith will still see the Jedi colours for a split second after a reload. Fixing that would require an
   inline script that reads the session before the app loads, which is not worth it here. In `index.html`:

   **✎ `index.html`** — changed
   <!-- from: tutorial/steps/18-academy-themes/index.html -->
   ```html
   <!doctype html>
   <!--
     data-academy right here, not only via Vue: otherwise the neutral palette
     flashes briefly on load, before useAcademyTheme() sets the attribute.
   -->
   <html lang="en" data-academy="jedi">
   ```

8. **Add the crests as inline SVG,** one per academy, with `fill="currentColor"`. They then take on the
   text colour and follow the theme automatically, so you do not need an icon library for four symbols.
   Create one component per crest in `components/emblems/`, and let `AcademyEmblem.vue` choose one with a
   `Record<AcademyId, …>` and `<component :is>`. Copy the four SVG files from
   [`tutorial/steps/18-academy-themes/src/components/emblems/`](../../steps/18-academy-themes/src/components/emblems/),
   since drawing paths by hand is not what this chapter teaches. The crests appear in the navigation, on the cards of the sign-in screen and in the banner.

   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/EmpireEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/JediEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/RebelEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/SithEmblem.vue -->

   `AcademyEmblem.vue` is short enough to type:

   **★ `src/components/AcademyEmblem.vue`** — new file
   <!-- from: tutorial/steps/18-academy-themes/src/components/AcademyEmblem.vue -->
   ```vue
   <script setup lang="ts">
   import type { AcademyId } from '@/types/domain'
   import JediEmblem from './emblems/JediEmblem.vue'
   import SithEmblem from './emblems/SithEmblem.vue'
   import EmpireEmblem from './emblems/EmpireEmblem.vue'
   import RebelEmblem from './emblems/RebelEmblem.vue'

   /**
    * Picks the crest for an academy.
    *
    * A `Record<AcademyId, ...>` instead of a v-if chain: add a fifth academy and
    * the missing entry is a compile error instead of a silent gap on screen.
    */
   defineProps<{ academyId: AcademyId }>()

   const EMBLEMS = {
     jedi: JediEmblem,
     sith: SithEmblem,
     empire: EmpireEmblem,
     rebels: RebelEmblem,
   } as const satisfies Record<AcademyId, unknown>
   </script>

   <template>
     <!-- `<component :is>` renders whichever component the expression yields. -->
     <component :is="EMBLEMS[academyId]" />
   </template>
   ```

   And in `src/components/AppNav.vue` the crest appears next to the name:

   **✎ `src/components/AppNav.vue`** — changed
   <!-- from: tutorial/steps/18-academy-themes/src/components/AppNav.vue -->
   ```vue
   <script setup lang="ts">
   import { storeToRefs } from 'pinia'
   import { RouterLink } from 'vue-router'
   import { signOut } from '@/router'
   import { useAuthStore } from '@/stores/auth'
   import BaseButton from '@/components/base/BaseButton.vue'
   import AcademyEmblem from '@/components/AcademyEmblem.vue'
   …
   <template>
     <!-- bg-surface/85: the token at 85 % opacity. With backdrop-blur the page shines through. -->
     <header class="border-b border-line bg-surface/85 backdrop-blur">
       <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
         <RouterLink :to="{ name: 'home' }" class="flex items-center gap-2.5">
           <!-- The crest inherits text-link through currentColor - and follows the theme. -->
           <span v-if="academy" class="block h-7 w-7 text-link">
             <AcademyEmblem :academy-id="academy.id" />
           </span>
           <span class="text-sm font-semibold tracking-tight">
             {{ academy?.shortName ?? 'Galactic Gradebook' }}
           </span>
         </RouterLink>
   ```

9. **Add a photo to the banner.** Copy the four images from
   [`tutorial/steps/18-academy-themes/public/backgrounds/`](../../steps/18-academy-themes/public/backgrounds/)
   into your own `public/backgrounds/`. Files in `public/` are served unchanged from the root of the
   site, for example as `/backgrounds/sith.jpg`. In `AcademyBanner`, the image lies at the bottom, an
   overlay with `bg-black/55` on top of it keeps white text readable, and the crest stands next to the
   name. The `<img>` gets `alt=""`, because it is decoration and the name is already there as text. In `src/components/AcademyBanner.vue`:

   **✎ `src/components/AcademyBanner.vue`** — changed
   <!-- from: tutorial/steps/18-academy-themes/src/components/AcademyBanner.vue -->
   ```vue
   <script setup lang="ts">
   import type { Academy } from '@/types/domain'
   import AcademyEmblem from './AcademyEmblem.vue'

   /**
    * The academy's header band: crest, name and motto over a space photograph.
    *
    * Why a band and not a full-page background: two of the four academies have
    * light surfaces. A dark photo behind the whole page would fight readability
    * there. As a bounded band with a dark overlay, the same image works in all
    * four palettes.
    */
   …
     title?: string
     subtitle?: string
   }>()
   </script>

   <template>
     <div class="relative overflow-hidden rounded-card">
       <!--
         alt="" is right here, not an oversight: the image is pure decoration.
         Reading a description aloud would only hold up a screen reader - name
         and motto are right there as text anyway.
       -->
       <img
         :src="`/backgrounds/${academy.id}.jpg`"
         alt=""
         class="h-36 w-full object-cover sm:h-40"
         loading="lazy"
       />

       <!-- Dark overlay: keeps the white text readable over any image. -->
       <div class="absolute inset-0 bg-black/55"></div>

       <div class="absolute inset-0 flex items-center gap-4 px-5 sm:px-7">
         <span class="hidden h-12 w-12 shrink-0 text-white/90 sm:block">
           <AcademyEmblem :academy-id="academy.id" />
         </span>
         <div class="min-w-0">
           <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
             {{ title ?? academy.name }}
           </h1>
           <p class="mt-0.5 truncate text-sm text-white/80 italic">
             {{ subtitle ?? `“${academy.motto}”` }}
           </p>
         </div>
       </div>
     </div>
   ```

## What's still simplified

The themes are complete. A few things remain.

| Simplification | Why that's fine for now | Cleaned up in |
| --- | --- | --- |
| Names and mottos are still in the master data. | They depend on the language. | [Chapter 21](21-i18n.md) |
| No test checks that all four themes are consistent. | Tests are the next chapter. | [Chapter 19](19-tests-vitest.md) |
| The themes ignore the `prefers-color-scheme` setting. | The academy deliberately takes precedence. | — |

## Review

Before you continue, check that your app behaves as follows.

- [ ] Choosing another academy on the sign-in screen changes the **whole** appearance.
- [ ] After signing in, the theme of the signed-in person's academy applies.
- [ ] Signing out does not cause a sudden change of colours, not even after a reload.
- [ ] You can tell the Empire and the Sith apart even without reading any text.
- [ ] In the dark themes, scrollbars and form controls are dark too.
- [ ] A reload does not flash an unthemed page.
- [ ] No component checks the academy in order to choose colours.
- [ ] Signing in as `yoda`, `bane`, `thrawn` and `organa` shows four clearly different looks.
- [ ] Before you sign in, the sign-in screen shows the Jedi design, not the neutral palette.
- [ ] Every text colour reaches a contrast of 4.5:1 in all four academies, measured rather than
      guessed.
- [ ] You can explain why `previewAcademyId` sits outside the composable function, while
      `useGradeStats` creates its state inside.

## Commit

Four academies now have their own look, so save this state.

```bash
git add -A && git commit -m "feat: four academy themes via data-academy"
```

## Further reading

- [Concepts: Styling and theming](../concepts/12-styling-tailwind.md) looks at the four themes in
  detail.
- `reference/src/assets/main.css` and `reference/src/composables/useAcademyTheme.ts` show the finished
  versions.
- `reference/src/components/emblems/` contains the four crests.
- [How-to: Add an academy theme](../how-to/add-an-academy-theme.md).

## Code at the end of this chapter

<!-- listing:start -->

Snapshot: [`tutorial/steps/18-academy-themes/`](../../steps/18-academy-themes/) — the complete project at this point.
Compare it with yours (run from the tutorial repository). This opens every file that differs in VS Code's diff editor, yours on the left:

```bash
scripts/compare.sh 18
```

Or in the terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/18-academy-themes
```

**16 new or changed, 0 deleted** (★ new, ✎ changed):

```text
.vscode/
  extensions.json
public/
  backgrounds/
    empire.jpg ...................     ★ new  (binary)
    jedi.jpg .....................     ★ new  (binary)
    rebels.jpg ...................     ★ new  (binary)
    sith.jpg .....................     ★ new  (binary)
  favicon.svg
src/
  assets/
    main.css ..................... ✎ changed
  components/
    base/
      BaseBadge.vue
      BaseButton.vue
      BaseCard.vue
      BaseDialog.vue
      BaseInput.vue
      BaseTable.vue
      EmptyState.vue
    emblems/
      EmpireEmblem.vue ...........     ★ new
      JediEmblem.vue .............     ★ new
      RebelEmblem.vue ............     ★ new
      SithEmblem.vue .............     ★ new
    AcademyBanner.vue ............ ✎ changed
    AcademyEmblem.vue ............     ★ new
    AppNav.vue ................... ✎ changed
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useAcademyTheme.ts ...........     ★ new
    useGradeStats.ts
    useLocalStorage.ts
    useRandomGrades.ts
  data/
    academies.ts
    lecturers.ts
    seed.ts
    students.ts
    subjects.ts
  lib/
    collection.ts
    grades.ts
    strings.ts
  router/
    index.ts
  stores/
    auth.ts
    grades.ts
  types/
    domain.ts
  views/
    lecturer/
      GradeEntryView.vue
      SubjectListView.vue
    student/
      DashboardView.vue
      SubjectMirrorView.vue
    LoginView.vue ................ ✎ changed
    NotFoundView.vue
  App.vue ........................ ✎ changed
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html ....................... ✎ changed
package-lock.json  (generated)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In changed files, lines marked `+` are new (green) and lines marked `-` are removed (red); everything else is unchanged.

<details><summary><code>public/backgrounds/empire.jpg</code> — new (binary)</summary>

Binary file — copy it from [`tutorial/steps/18-academy-themes/public/backgrounds/empire.jpg`](../../steps/18-academy-themes/public/backgrounds/empire.jpg).

</details>

<details><summary><code>public/backgrounds/jedi.jpg</code> — new (binary)</summary>

Binary file — copy it from [`tutorial/steps/18-academy-themes/public/backgrounds/jedi.jpg`](../../steps/18-academy-themes/public/backgrounds/jedi.jpg).

</details>

<details><summary><code>public/backgrounds/rebels.jpg</code> — new (binary)</summary>

Binary file — copy it from [`tutorial/steps/18-academy-themes/public/backgrounds/rebels.jpg`](../../steps/18-academy-themes/public/backgrounds/rebels.jpg).

</details>

<details><summary><code>public/backgrounds/sith.jpg</code> — new (binary)</summary>

Binary file — copy it from [`tutorial/steps/18-academy-themes/public/backgrounds/sith.jpg`](../../steps/18-academy-themes/public/backgrounds/sith.jpg).

</details>

<details open><summary><code>src/assets/main.css</code> — changed</summary>

```diff
 @import 'tailwindcss';
 
 /*
   Tailwind 4 is configured CSS-first: no tailwind.config.js any more.
   Everything inside @theme becomes CSS custom properties AND utility classes,
   i.e. --color-grade-1 automatically produces bg-grade-1, text-grade-1, ...
 
-  The names are SEMANTIC: `surface`, `ink`, `line` say what a color is for,
-  not what it looks like. `bg-surface` can be dark in another theme;
-  `bg-gray-100` can't. Chapter 18 builds on exactly that.
+  What the theming further down relies on: Tailwind outputs its utilities as
+  a reference, not as a baked-in value -
+
+      .bg-brand-600 { background-color: var(--color-brand-600) }
+
+  So redefining the custom property under a selector is enough to recolor
+  every use on the page.
 */
 @theme {
+  /* Neutral defaults - they apply wherever no academy is set. */
   --color-brand-50: oklch(0.97 0.01 250);
   --color-brand-100: oklch(0.93 0.02 250);
   --color-brand-500: oklch(0.6 0.1 250);
   --color-brand-600: oklch(0.52 0.1 250);
   --color-brand-700: oklch(0.44 0.09 250);
 
-  /* Surfaces and text. */
+  /* Surfaces and text. Overridden per academy. */
   --color-surface: oklch(0.99 0 0);
   --color-surface-2: oklch(0.97 0.003 250);
   --color-line: oklch(0.9 0.005 250);
   --color-ink: oklch(0.25 0.02 250);
   --color-ink-soft: oklch(0.52 0.02 250);
 
   /*
     Link and status colors kept apart from --color-brand-*.
     Reason: brand-600 has to carry WHITE text (buttons) and at the same time
     stay readable as a text color on the surface. One value can't do both.
+    On the dark academies these tokens sit considerably lighter.
   */
   --color-link: oklch(0.5 0.1 250);
   --color-ok: oklch(0.45 0.13 155);
   --color-warn: oklch(0.5 0.12 70);
 
   /* Grade colors: 1 = best to 5 = worst. */
   --color-grade-1: oklch(0.65 0.16 155);
   --color-grade-2: oklch(0.72 0.16 130);
   --color-grade-3: oklch(0.78 0.15 85);
   --color-grade-4: oklch(0.7 0.16 55);
   --color-grade-5: oklch(0.62 0.19 25);
 
   /* Shape and type belong to the identity just as much as color does. */
   --radius-card: 0.75rem;
   --font-display: ui-sans-serif, system-ui, sans-serif;
   --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
+
+  /* How widely headings are letter-spaced - clearly so for the Empire. */
   --tracking-display: 0em;
 }
 
+/* ===================================================================
+   The four academies.
+
+   Each one redefines the same properties. They differ on several levels
+   at once, on purpose - color alone isn't enough to tell the Empire and
+   the Sith apart.
+   =================================================================== */
+
+/* --- Jedi: light, teal, soft. Calm and open. ----------------------- */
+[data-academy='jedi'] {
+  --color-brand-50: oklch(0.96 0.03 195);
+  --color-brand-100: oklch(0.91 0.06 195);
+  --color-brand-500: oklch(0.66 0.12 195);
+  --color-brand-600: oklch(0.57 0.12 195);
+  --color-brand-700: oklch(0.47 0.1 195);
+
+  --color-surface: oklch(0.99 0.005 195);
+  --color-surface-2: oklch(0.96 0.012 195);
+  --color-line: oklch(0.88 0.02 195);
+  --color-ink: oklch(0.26 0.03 220);
+  --color-ink-soft: oklch(0.52 0.025 210);
+
+  --color-link: oklch(0.5 0.12 200);
+  --color-ok: oklch(0.45 0.13 155);
+  --color-warn: oklch(0.5 0.12 70);
+
+  --radius-card: 1rem;
+  --font-display: ui-sans-serif, system-ui, sans-serif;
+  --tracking-display: -0.015em;
+}
+
+/* --- Sith: deep black, crimson into purple, serif. Occult, glowing. -- */
+[data-academy='sith'] {
+  --color-brand-50: oklch(0.32 0.09 12);
+  --color-brand-100: oklch(0.38 0.13 12);
+  --color-brand-500: oklch(0.55 0.21 12);
+  --color-brand-600: oklch(0.48 0.22 10);
+  --color-brand-700: oklch(0.4 0.2 8);
+
+  /* Almost black with a tinge of red - NOT the Empire's steel grey. */
+  --color-surface: oklch(0.16 0.018 15);
+  --color-surface-2: oklch(0.21 0.025 15);
+  --color-line: oklch(0.31 0.045 12);
+  --color-ink: oklch(0.94 0.012 20);
+  --color-ink-soft: oklch(0.68 0.03 15);
+
+  /* Much lighter than brand-600: on an almost black background, text has
+     to reach at least 4.5:1. Measured, not guessed. */
+  --color-link: oklch(0.74 0.16 18);
+  --color-ok: oklch(0.78 0.15 158);
+  --color-warn: oklch(0.83 0.13 80);
+
+  --radius-card: 0.125rem;
+  --font-display: ui-serif, Georgia, 'Times New Roman', serif;
+  --tracking-display: 0.01em;
+}
+
+/* --- Empire: cold steel grey, signal red, radius 0, capitals. ------- */
+[data-academy='empire'] {
+  --color-brand-50: oklch(0.36 0.02 250);
+  --color-brand-100: oklch(0.44 0.03 250);
+  --color-brand-500: oklch(0.58 0.21 27);
+  --color-brand-600: oklch(0.52 0.23 27);
+  --color-brand-700: oklch(0.44 0.21 27);
+
+  /* Neutral grey without any red - the contrast to Korriban. */
+  --color-surface: oklch(0.22 0.004 250);
+  --color-surface-2: oklch(0.28 0.005 250);
+  --color-line: oklch(0.4 0.008 250);
+  --color-ink: oklch(0.95 0.002 250);
+  --color-ink-soft: oklch(0.7 0.006 250);
+
+  --color-link: oklch(0.76 0.15 30);
+  --color-ok: oklch(0.78 0.15 158);
+  --color-warn: oklch(0.83 0.13 80);
+
+  --radius-card: 0;
+  --font-display: ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, monospace;
+  --tracking-display: 0.12em;
+}
+
+/* --- Rebels: warm, orange and sand, medium rounding. --------------- */
+[data-academy='rebels'] {
+  --color-brand-50: oklch(0.96 0.035 65);
+  --color-brand-100: oklch(0.9 0.07 65);
+  --color-brand-500: oklch(0.7 0.17 55);
+  --color-brand-600: oklch(0.62 0.18 50);
+  --color-brand-700: oklch(0.52 0.16 45);
+
+  --color-surface: oklch(0.98 0.012 75);
+  --color-surface-2: oklch(0.95 0.025 75);
+  --color-line: oklch(0.87 0.035 70);
+  --color-ink: oklch(0.28 0.035 55);
+  --color-ink-soft: oklch(0.5 0.04 60);
+
+  --color-link: oklch(0.5 0.16 45);
+  --color-ok: oklch(0.45 0.13 155);
+  --color-warn: oklch(0.5 0.12 70);
+
+  --radius-card: 0.5rem;
+  --font-display: ui-sans-serif, system-ui, sans-serif;
+  --tracking-display: 0.005em;
+}
+
+/* Sith and Empire bring their own darkness. color-scheme tells the browser,
+   so scrollbars and native form controls turn dark too. */
 html {
   color-scheme: light;
 }
+html[data-academy='sith'],
+html[data-academy='empire'] {
+  color-scheme: dark;
+}
 
 body {
   background-color: var(--color-surface-2);
   color: var(--color-ink);
   font-family: var(--font-sans);
   -webkit-font-smoothing: antialiased;
 }
 
+/* Headings carry the academy's typeface. */
 h1,
 h2 {
   font-family: var(--font-display);
   letter-spacing: var(--tracking-display);
+}
+
+/* The Empire writes in capitals. Only there. */
+[data-academy='empire'] h1,
+[data-academy='empire'] h2 {
+  text-transform: uppercase;
 }
 
 /* A visible focus ring for keyboard users - don't optimise it away. */
 :focus-visible {
   outline: 2px solid var(--color-brand-500);
   outline-offset: 2px;
 }
```

</details>

<details><summary><code>src/components/emblems/EmpireEmblem.vue</code> — new</summary>

```vue
<script setup lang="ts">
/** A strict radial sign - everything straight, everything evenly spaced. */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="26" stroke="currentColor" stroke-width="3" />
    <circle cx="32" cy="32" r="9" fill="currentColor" />
    <!-- Eight spokes, exactly even -->
    <g stroke="currentColor" stroke-width="4" stroke-linecap="butt">
      <path d="M32 6 L32 20" />
      <path d="M32 44 L32 58" />
      <path d="M6 32 L20 32" />
      <path d="M44 32 L58 32" />
      <path d="M14 14 L23 23" />
      <path d="M41 41 L50 50" />
      <path d="M50 14 L41 23" />
      <path d="M23 41 L14 50" />
    </g>
  </svg>
</template>
```

</details>

<details><summary><code>src/components/emblems/JediEmblem.vue</code> — new</summary>

```vue
<script setup lang="ts">
/**
 * A rising wing - calm and ascent.
 *
 * A drawing of our own, not a downloaded logo: `currentColor` lets the crest
 * inherit the text color, it scales without loss and needs no network.
 */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- Blade -->
    <path d="M32 6 L32 44" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" />
    <!-- Wings -->
    <path
      d="M32 20 C22 24 16 32 14 42 C20 36 26 32 32 31 C38 32 44 36 50 42 C48 32 42 24 32 20 Z"
      fill="currentColor"
      opacity="0.85"
    />
    <!-- Base ring -->
    <circle cx="32" cy="49" r="6" stroke="currentColor" stroke-width="3" />
  </svg>
</template>
```

</details>

<details><summary><code>src/components/emblems/RebelEmblem.vue</code> — new</summary>

```vue
<script setup lang="ts">
/** An arc reaching upward - a new start, open at the top. */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- Open ring, closed at the bottom -->
    <path
      d="M10 30 A22 22 0 0 0 32 56 A22 22 0 0 0 54 30"
      stroke="currentColor"
      stroke-width="4"
      stroke-linecap="round"
    />
    <!-- Rising flame -->
    <path d="M32 4 L40 30 L32 24 L24 30 Z" fill="currentColor" />
    <!-- Side flares -->
    <path d="M18 22 L24 38 L20 36 L15 30 Z" fill="currentColor" opacity="0.7" />
    <path d="M46 22 L40 38 L44 36 L49 30 Z" fill="currentColor" opacity="0.7" />
  </svg>
</template>
```

</details>

<details><summary><code>src/components/emblems/SithEmblem.vue</code> — new</summary>

```vue
<script setup lang="ts">
/** A downward trident - points instead of curves. */
</script>

<template>
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <!-- Middle point -->
    <path d="M32 4 L37 34 L32 60 L27 34 Z" fill="currentColor" />
    <!-- Outer points -->
    <path d="M12 12 L22 34 L20 50 L14 34 Z" fill="currentColor" opacity="0.75" />
    <path d="M52 12 L42 34 L44 50 L50 34 Z" fill="currentColor" opacity="0.75" />
    <!-- Crossbar -->
    <path d="M10 28 L54 28" stroke="currentColor" stroke-width="2.5" opacity="0.6" />
  </svg>
</template>
```

</details>

<details open><summary><code>src/components/AcademyBanner.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import type { Academy } from '@/types/domain'
+import AcademyEmblem from './AcademyEmblem.vue'
 
 /**
- * The academy's header band: name and motto, or a title and subtitle of
- * your own. Chapter 18 adds a crest and a background image.
+ * The academy's header band: crest, name and motto over a space photograph.
+ *
+ * Why a band and not a full-page background: two of the four academies have
+ * light surfaces. A dark photo behind the whole page would fight readability
+ * there. As a bounded band with a dark overlay, the same image works in all
+ * four palettes.
  */
 const { academy, title, subtitle } = defineProps<{
   academy: Academy
   title?: string
   subtitle?: string
 }>()
 </script>
 
 <template>
-  <div class="rounded-card bg-brand-600 px-5 py-6 sm:px-7">
-    <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
-      {{ title ?? academy.name }}
-    </h1>
-    <p class="mt-0.5 truncate text-sm text-white/80 italic">
-      {{ subtitle ?? `“${academy.motto}”` }}
-    </p>
+  <div class="relative overflow-hidden rounded-card">
+    <!--
+      alt="" is right here, not an oversight: the image is pure decoration.
+      Reading a description aloud would only hold up a screen reader - name
+      and motto are right there as text anyway.
+    -->
+    <img
+      :src="`/backgrounds/${academy.id}.jpg`"
+      alt=""
+      class="h-36 w-full object-cover sm:h-40"
+      loading="lazy"
+    />
+
+    <!-- Dark overlay: keeps the white text readable over any image. -->
+    <div class="absolute inset-0 bg-black/55"></div>
+
+    <div class="absolute inset-0 flex items-center gap-4 px-5 sm:px-7">
+      <span class="hidden h-12 w-12 shrink-0 text-white/90 sm:block">
+        <AcademyEmblem :academy-id="academy.id" />
+      </span>
+      <div class="min-w-0">
+        <h1 class="truncate text-xl font-semibold text-white sm:text-2xl">
+          {{ title ?? academy.name }}
+        </h1>
+        <p class="mt-0.5 truncate text-sm text-white/80 italic">
+          {{ subtitle ?? `“${academy.motto}”` }}
+        </p>
+      </div>
+    </div>
   </div>
 </template>
```

</details>

<details><summary><code>src/components/AcademyEmblem.vue</code> — new</summary>

```vue
<script setup lang="ts">
import type { AcademyId } from '@/types/domain'
import JediEmblem from './emblems/JediEmblem.vue'
import SithEmblem from './emblems/SithEmblem.vue'
import EmpireEmblem from './emblems/EmpireEmblem.vue'
import RebelEmblem from './emblems/RebelEmblem.vue'

/**
 * Picks the crest for an academy.
 *
 * A `Record<AcademyId, ...>` instead of a v-if chain: add a fifth academy and
 * the missing entry is a compile error instead of a silent gap on screen.
 */
defineProps<{ academyId: AcademyId }>()

const EMBLEMS = {
  jedi: JediEmblem,
  sith: SithEmblem,
  empire: EmpireEmblem,
  rebels: RebelEmblem,
} as const satisfies Record<AcademyId, unknown>
</script>

<template>
  <!-- `<component :is>` renders whichever component the expression yields. -->
  <component :is="EMBLEMS[academyId]" />
</template>
```

</details>

<details open><summary><code>src/components/AppNav.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { storeToRefs } from 'pinia'
 import { RouterLink } from 'vue-router'
 import { signOut } from '@/router'
 import { useAuthStore } from '@/stores/auth'
 import BaseButton from '@/components/base/BaseButton.vue'
+import AcademyEmblem from '@/components/AcademyEmblem.vue'
 
 const auth = useAuthStore()
 
 // storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
 // the value once, and the navigation would never update.
 const { currentUser, academy, isLecturer } = storeToRefs(auth)
 </script>
 
 <template>
   <!-- bg-surface/85: the token at 85 % opacity. With backdrop-blur the page shines through. -->
   <header class="border-b border-line bg-surface/85 backdrop-blur">
     <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
-      <RouterLink :to="{ name: 'home' }" class="text-sm font-semibold tracking-tight">
-        {{ academy?.shortName ?? 'Galactic Gradebook' }}
+      <RouterLink :to="{ name: 'home' }" class="flex items-center gap-2.5">
+        <!-- The crest inherits text-link through currentColor - and follows the theme. -->
+        <span v-if="academy" class="block h-7 w-7 text-link">
+          <AcademyEmblem :academy-id="academy.id" />
+        </span>
+        <span class="text-sm font-semibold tracking-tight">
+          {{ academy?.shortName ?? 'Galactic Gradebook' }}
+        </span>
       </RouterLink>
 
       <!-- One link per role. `active-class` applies while the route matches. -->
       <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
         <RouterLink
           :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
           class="rounded-card px-3 py-1.5 text-ink-soft hover:bg-surface-2"
           active-class="bg-surface-2 font-medium text-ink"
         >
           {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
         </RouterLink>
       </nav>
 
       <div v-if="currentUser" class="ml-auto flex items-center gap-3">
         <!-- `hidden sm:inline`: on a phone the greeting gives way to the button. -->
         <span class="hidden text-sm text-ink-soft sm:inline">
           Hello {{ currentUser.firstName }}
         </span>
         <BaseButton variant="ghost" @click="signOut">Sign out</BaseButton>
       </div>
     </div>
   </header>
 </template>
```

</details>

<details><summary><code>src/composables/useAcademyTheme.ts</code> — new</summary>

```ts
import { ref, watch, watchEffect } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import type { AcademyId } from '@/types/domain'

/** What the page starts with while nobody is signed in. */
const DEFAULT_ACADEMY: AcademyId = 'jedi'

/**
 * The previewed academy - what applies without a sign-in.
 *
 * CAUTION, this is the key difference in this module: the `ref` sits
 * **outside** the function. So it exists exactly ONCE for the whole app, and
 * every caller shares the same value.
 *
 * A `ref` INSIDE a composable function (like in `useGradeStats`) creates a
 * fresh one on every call instead. Both are correct - you just have to know
 * which one you're writing.
 */
const previewAcademyId = ref<AcademyId>(DEFAULT_ACADEMY)

/** The academy choice on the sign-in screen. */
export function useAcademyPreview() {
  return { previewAcademyId }
}

/**
 * Ties the look to the academy - the real one when signed in, the previewed
 * one otherwise.
 *
 * The entire switch is one attribute on the <html> element:
 *
 *   <html data-academy="sith">
 *
 * `assets/main.css` hangs four palettes off it that give the same CSS custom
 * properties different values. Because Tailwind outputs its utilities as
 * `var(--color-…)`, every `bg-brand-600` on the page changes - without a
 * single component knowing which academy it's rendering for.
 */
export function useAcademyTheme(): void {
  const { academy } = storeToRefs(useAuthStore())

  // After signing in, remember the real academy as the preview. Otherwise
  // signing out would be a visual jump: someone signing out of Sith would land
  // back in the bright Jedi design.
  // `immediate`: after a reload the restored session is already there when this
  // runs. It never "changes", but it has to be remembered all the same.
  watch(
    academy,
    (value) => {
      if (value !== null) previewAcademyId.value = value.id
    },
    { immediate: true },
  )

  // watchEffect instead of watch: the dependencies are detected on the first
  // run, and that first run happens immediately - exactly what's needed here.
  watchEffect(() => {
    document.documentElement.dataset.academy = academy.value?.id ?? previewAcademyId.value
  })
}
```

</details>

<details open><summary><code>src/views/LoginView.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { computed, ref } from 'vue'
 import { useRoute, useRouter } from 'vue-router'
 import { storeToRefs } from 'pinia'
 import { academies, accessEntriesFor } from '@/data/seed'
 import { useAuthStore } from '@/stores/auth'
 import { useGradesStore } from '@/stores/grades'
 import { homeRouteFor } from '@/router'
-import type { AcademyId } from '@/types/domain'
+import { useAcademyPreview } from '@/composables/useAcademyTheme'
 import BaseButton from '@/components/base/BaseButton.vue'
 import BaseCard from '@/components/base/BaseCard.vue'
 import BaseDialog from '@/components/base/BaseDialog.vue'
 import BaseInput from '@/components/base/BaseInput.vue'
+import AcademyEmblem from '@/components/AcademyEmblem.vue'
 
 const auth = useAuthStore()
 const gradesStore = useGradesStore()
 const router = useRouter()
 const route = useRoute()
 
 // storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
 // value once, and the connection to the store is gone.
 const { error } = storeToRefs(auth)
 
 const username = ref('')
 const password = ref('')
 const accountsOpen = ref(false)
 
-/** Which academy the accounts list shows. Chapter 18 also switches the design with it. */
-const selectedAcademyId = ref<AcademyId>('jedi')
+// Shared state from the composable: the same choice that switches the theme.
+// That's why a v-model is enough here - the recoloring happens elsewhere.
+const { previewAcademyId: selectedAcademyId } = useAcademyPreview()
 const selectedAcademy = computed(() => academies.require(selectedAcademyId.value))
 
 // A computed, not a constant: picking another academy recomputes the list.
 const accounts = computed(() => accessEntriesFor(selectedAcademyId.value))
 
 function handleSubmit() {
   if (!auth.login(username.value, password.value)) {
     password.value = ''
     return
   }
 
   // `redirect` comes from the guard when someone opened a protected URL
   // directly. It's a query parameter and therefore controlled from outside, so
   // accept only a path within this app. `router.push` never leaves the site,
   // but `window.location` would - and `//example.com` also starts with "/".
   const redirect = route.query.redirect
   if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
     router.push(redirect)
     return
   }
 
   router.push(homeRouteFor(auth.role!))
 }
 
 /** Copies an account from the list into both fields. */
 function pickLogin(login: string) {
   username.value = login
   password.value = login
   auth.clearError()
   accountsOpen.value = false
 }
 
 function resetData() {
   const confirmed = window.confirm(
     'All recorded assessments will be restored to their shipped state. Continue?',
   )
   if (confirmed) gradesStore.resetAll()
 }
 </script>
 
 <template>
   <div class="mx-auto max-w-3xl space-y-8">
+    <div class="text-center">
+      <h1 class="text-2xl font-semibold">Galactic Gradebook</h1>
+      <p class="mt-1 text-sm text-ink-soft">Four academies, one sign-in</p>
+    </div>
+
     <!--
       Real radio buttons instead of four <button>s: grouping, arrow-key
       navigation and focus behaviour come from the browser this way. Only the
       <label> is visible; the input sits next to it as sr-only.
     -->
     <fieldset>
       <legend class="mb-3 w-full text-center text-sm font-medium text-ink-soft">
-        Choose an academy
+        Choose an academy — the look switches right away
       </legend>
 
       <div class="grid gap-3 sm:grid-cols-2">
         <label
           v-for="academy in academies.all()"
           :key="academy.id"
-          class="flex cursor-pointer flex-col rounded-card bg-surface p-4"
+          class="flex cursor-pointer items-start gap-3 rounded-card bg-surface p-4 transition-colors"
           :class="
             selectedAcademyId === academy.id
               ? 'ring-2 ring-link'
               : 'ring-1 ring-line hover:bg-surface-2'
           "
         >
           <input
             v-model="selectedAcademyId"
             type="radio"
             name="academy"
             :value="academy.id"
             class="sr-only"
           />
-          <span class="font-medium">{{ academy.name }}</span>
-          <span class="mt-0.5 text-xs text-ink-soft italic">“{{ academy.motto }}”</span>
+          <span
+            class="mt-0.5 block h-8 w-8 shrink-0"
+            :class="selectedAcademyId === academy.id ? 'text-link' : 'text-ink-soft'"
+          >
+            <AcademyEmblem :academy-id="academy.id" />
+          </span>
+          <span class="min-w-0">
+            <span class="block font-medium">{{ academy.name }}</span>
+            <span class="mt-0.5 block text-xs text-ink-soft italic">“{{ academy.motto }}”</span>
+          </span>
         </label>
       </div>
     </fieldset>
 
     <div class="mx-auto max-w-md">
       <BaseCard title="Sign in" subtitle="Username and password are both the last name.">
         <!--
           A real <form> with @submit.prevent instead of a button with @click:
           only then does Enter in a field work, and password managers
           recognise it.
         -->
         <form class="space-y-4" @submit.prevent="handleSubmit">
           <BaseInput
             v-model="username"
             label="Username"
             autocomplete="username"
             placeholder="e.g. yoda"
             @update:model-value="auth.clearError()"
           />
           <BaseInput
             v-model="password"
             label="Password"
             type="password"
             autocomplete="current-password"
             :error="error"
           />
           <BaseButton type="submit" block>Sign in</BaseButton>
         </form>
 
         <div class="mt-4 border-t border-line pt-4">
           <BaseButton variant="secondary" block @click="accountsOpen = true">
             Show accounts of {{ selectedAcademy.shortName }}
           </BaseButton>
         </div>
       </BaseCard>
 
       <p class="mt-6 text-center text-xs text-ink-soft">
         All assessments live in this browser only.
         <button type="button" class="underline hover:text-ink" @click="resetData">
           Reset demo data
         </button>
       </p>
     </div>
 
     <BaseDialog
       v-model="accountsOpen"
       :title="`Accounts — ${selectedAcademy.name}`"
       description="Picking one fills in username and password. Both are the last name, lowercased."
     >
       <ul class="divide-y divide-line">
         <li v-for="entry in accounts" :key="entry.id">
           <button
             type="button"
             class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-link"
             @click="pickLogin(entry.login)"
           >
             <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
               {{
                 entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
               }}
             </span>
             <code class="shrink-0 font-mono text-xs text-ink-soft">{{ entry.login }}</code>
           </button>
         </li>
       </ul>
     </BaseDialog>
   </div>
 </template>
```

</details>

<details open><summary><code>src/App.vue</code> — changed</summary>

```diff
 <script setup lang="ts">
 import { RouterView } from 'vue-router'
 import AppNav from '@/components/AppNav.vue'
+import { useAcademyTheme } from '@/composables/useAcademyTheme'
+
+// Sets data-academy on <html> and with it switches the entire palette.
+// Called once here, it applies to the whole app.
+useAcademyTheme()
 </script>
 
 <template>
   <div class="min-h-dvh">
     <AppNav />
     <!-- Mobile first: px-4 on a phone, the max width only bites on wide screens. -->
     <main class="mx-auto max-w-5xl px-4 py-8">
       <!-- The router renders the view that matches the URL here. -->
       <RouterView />
     </main>
   </div>
 </template>
```

</details>

<details open><summary><code>index.html</code> — changed</summary>

```diff
 <!doctype html>
-<html lang="en">
+<!--
+  data-academy right here, not only via Vue: otherwise the neutral palette
+  flashes briefly on load, before useAcademyTheme() sets the attribute.
+-->
+<html lang="en" data-academy="jedi">
   <head>
     <meta charset="UTF-8" />
     <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
     <title>Galactic Gradebook</title>
   </head>
   <body>
     <div id="app"></div>
     <script type="module" src="/src/main.ts"></script>
   </body>
 </html>
```

</details>

<!-- listing:end -->
