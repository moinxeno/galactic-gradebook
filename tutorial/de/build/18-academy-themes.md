# Kapitel 18 — Vier Erscheinungsbilder, ein Attribut

> **Zeit:** ca. 1,5–2 h
> **Konzepte:** [Styling mit Tailwind](../concepts/12-styling-tailwind.md)

## Wo du stehst

Du hast eine Palette, Tokens mit sprechenden Namen und ein aufgeräumtes Layout. Jedi und Sith sehen
allerdings genau gleich aus.

## Was dazukommt

Du ergänzt vier Themes. Umgeschaltet wird über **ein** Attribut am `<html>`-Element, und keine Komponente
muss wissen, welche Akademie sie gerade zeichnet.

```mermaid
flowchart LR
  Theme["composables/useAcademyTheme.ts"] -->|setzt| Attr["&lt;html data-academy='sith'&gt;"]
  Attr -->|Selektor| Vars["--color-brand-600: …<br/>--color-surface: …"]
  Vars -->|"var()"| Util[".bg-brand-600 { background: var(--color-brand-600) }"]
  Util --> UI["jede Komponente, unverändert"]
```

## Die Beobachtung, auf der alles ruht

Tailwind schreibt seine Utilities als **Verweis** auf eine Variable und nicht als festen Wert:

<!-- example -->
```css
.bg-brand-600 { background-color: var(--color-brand-600) }
```

Es genügt deshalb, der Custom Property unter einem anderen Selektor einen neuen Wert zu geben, und jede
Verwendung auf der Seite wechselt die Farbe.

## Der Weg

> **Wenn etwas nicht passt.** Speichere nach jedem Schritt und sieh im Browser nach. Weicht deine
> Seite von dem ab, was der Text verspricht, führe `scripts/compare.sh 18` im Tutorial-Repository
> aus: Das Skript öffnet jede abweichende Datei neben dem Snapshot, deine Datei links. Nur wenn du gar
> nicht weiterkommst, kopierst du mit `scripts/compare.sh 18 --copy src/App.vue` eine einzelne
> Datei. Mehr dazu unter [Mit einem Snapshot vergleichen](../how-to/compare-with-a-snapshot.md).

1. **Ergänze vier Blöcke in `main.css`,** einen für jede Akademie, in der Form
   `[data-academy='jedi'] { --color-brand-600: …; … }`. Alle vier müssen **dieselben** Properties
   definieren, damit kein Theme versehentlich einen Wert von einem anderen erbt. Die Schritte 2 und 3 beschreiben, was in diese Blöcke gehört. In `src/assets/main.css`:

   **✎ `src/assets/main.css`** — geändert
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

2. **Unterscheide die Themes auf mehreren Ebenen.** Farbe allein trennt das Imperium nicht von den Sith,
   denn beide sind dunkel. Variiere auch den Eckenradius (`--radius-card`), die Schrift (`--font-display`)
   und die Laufweite (`--tracking-display`). Ein Design ist mehr als eine Farbe.

3. **Vergiss `color-scheme` nicht.** Ergänze bei den dunklen Akademien `color-scheme: dark`. Sonst bleiben
   Scrollbalken und die browsereigenen Formularelemente hell.

4. **Lege `composables/useAcademyTheme.ts` an.** Darin steckt eine Feinheit, die man einmal gesehen haben
   sollte:

   Schreibe jetzt die ganze Datei `src/composables/useAcademyTheme.ts`. Die Schritte 5 und 6 erklären ihre beiden anderen Teile:

   **★ `src/composables/useAcademyTheme.ts`** — neue Datei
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

   Der erste Teil mit dem `ref` außerhalb der Funktion ist der, den man sich ansehen sollte:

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

   Dieser `ref` steht **außerhalb** der Funktion, es gibt ihn also genau einmal, und alle, die
   `useAcademyPreview` aufrufen, teilen ihn. Ein `ref` **innerhalb** eines Composables, wie in
   `useGradeStats`, wird bei jedem Aufruf neu erzeugt. Beides ist richtig; du musst nur wissen, welches von
   beiden du gerade schreibst. Es ist dieselbe Unterscheidung wie beim `ref` auf Modulebene in
   [Kapitel 07](07-login-mock.md).

5. **Setze das Attribut:**

   **★ `src/composables/useAcademyTheme.ts`**
   <!-- from: tutorial/steps/18-academy-themes/src/composables/useAcademyTheme.ts -->
   ```ts
   watchEffect(() => {
     document.documentElement.dataset.academy = academy.value?.id ?? previewAcademyId.value
   })
   ```

   Wir verwenden hier `watchEffect` statt `watch`, weil es sofort läuft und selbst herausfindet, von welchen
   Werten es abhängt. Die Funktion wird einmal in `App.vue` aufgerufen und gilt damit für die ganze App. In `src/App.vue`:

   **✎ `src/App.vue`** — geändert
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

   **Probier's aus:** Öffne die Konsole der Browser-DevTools und tippe `document.documentElement.dataset.academy = 'rebels'`. Die ganze Seite ändert ihr Aussehen, weil jede Farbe ein Token ist und jedes Token für das Attribut neu definiert wird. Lade die Seite neu, um es rückgängig zu machen.

6. **Verbinde die Vorschau auf dem Anmeldebildschirm.** Die dort gewählte Akademie aus
   [Kapitel 15](15-four-academies.md) wird zu diesem gemeinsamen `previewAcademyId`. Ersetze den lokalen
   `ref` in `LoginView` durch:

   <!-- example -->
   ```ts
   const { previewAcademyId: selectedAcademyId } = useAcademyPreview()
   ```

   Das Template behält sein `v-model="selectedAcademyId"`, und die Seite wechselt die Farben von selbst. Ändere `src/views/LoginView.vue`:

   **✎ `src/views/LoginView.vue`** — geändert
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

   Es gibt noch eine Feinheit, die man erst beim Ausprobieren bemerkt: Nach der Anmeldung muss die
   angemeldete Akademie als Vorschau gemerkt werden. Sonst gäbe es beim Abmelden einen optischen Sprung,
   und wer die Sith-Akademie verlässt, stünde plötzlich im hellen Jedi-Design. Ergänze dafür diesen Watcher
   in `useAcademyTheme`:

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

   `immediate: true` zählt nach einem Neuladen. Die wiederhergestellte Sitzung ist von Anfang an da,
   `academy` *ändert* sich also nie, und ohne die Option würde sie nie gemerkt.

7. **Verhindere ein Aufblitzen beim Laden.** Zwischen dem ersten Zeichnen der Seite durch den Browser und
   dem Start von Vue erschiene die Seite kurz ohne Theme. Die Lösung gehört ins HTML und nicht ins
   JavaScript: `<html lang="en" data-academy="jedi">` in `index.html` wählt eine Palette, bevor eine einzige
   Zeile Skript gelaufen ist (siehe
   [Styling mit Tailwind](../concepts/12-styling-tailwind.md#das-aufblitzen-beim-laden)). Wer als Sith angemeldet
   ist, sieht nach einem Neuladen trotzdem für einen Sekundenbruchteil die Jedi-Farben. Das zu beheben,
   bräuchte ein Inline-Skript, das die Sitzung liest, bevor die App lädt, was sich hier nicht lohnt. In `index.html`:

   **✎ `index.html`** — geändert
   <!-- from: tutorial/steps/18-academy-themes/index.html -->
   ```html
   <!doctype html>
   <!--
     data-academy right here, not only via Vue: otherwise the neutral palette
     flashes briefly on load, before useAcademyTheme() sets the attribute.
   -->
   <html lang="en" data-academy="jedi">
   ```

8. **Ergänze die Wappen als Inline-SVG,** eines je Akademie, mit `fill="currentColor"`. Sie übernehmen dann
   die Textfarbe und folgen dem Theme von selbst, du brauchst also keine Icon-Bibliothek für vier Symbole.
   Lege je Wappen eine Komponente in `components/emblems/` an und lass `AcademyEmblem.vue` mit einem
   `Record<AcademyId, …>` und `<component :is>` eines auswählen. Kopiere die vier SVG-Dateien aus
   [`tutorial/steps/18-academy-themes/src/components/emblems/`](../../steps/18-academy-themes/src/components/emblems/),
   denn Pfade von Hand zu zeichnen ist nicht das, was dieses Kapitel vermittelt. Die Wappen erscheinen in
   der Navigation, auf den Karten des Anmeldebildschirms und im Banner.

   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/EmpireEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/JediEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/RebelEmblem.vue -->
   <!-- copy: tutorial/steps/18-academy-themes/src/components/emblems/SithEmblem.vue -->

   `AcademyEmblem.vue` ist kurz genug zum Abtippen:

   **★ `src/components/AcademyEmblem.vue`** — neue Datei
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

   Und in `src/components/AppNav.vue` erscheint das Wappen neben dem Namen:

   **✎ `src/components/AppNav.vue`** — geändert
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

9. **Ergänze ein Foto im Banner.** Kopiere die vier Bilder aus
   [`tutorial/steps/18-academy-themes/public/backgrounds/`](../../steps/18-academy-themes/public/backgrounds/)
   in dein eigenes `public/backgrounds/`. Dateien in `public/` werden unverändert von der Wurzel der Website
   ausgeliefert, etwa als `/backgrounds/sith.jpg`. In `AcademyBanner` liegt das Bild ganz unten, ein
   Overlay mit `bg-black/55` darüber hält weißen Text lesbar, und das Wappen steht neben dem Namen. Das
   `<img>` bekommt `alt=""`, weil es Dekoration ist und der Name schon als Text dasteht. In `src/components/AcademyBanner.vue`:

   **✎ `src/components/AcademyBanner.vue`** — geändert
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

## Was noch vereinfacht ist

Die Themes sind vollständig. Ein paar Dinge bleiben.

| Vereinfachung | Warum das reicht | Aufgeräumt in |
| --- | --- | --- |
| Namen und Mottos stehen noch in den Stammdaten. | Sie hängen von der Sprache ab. | [Kapitel 21](21-i18n.md) |
| Kein Test prüft, ob alle vier Themes einheitlich sind. | Tests sind das nächste Kapitel. | [Kapitel 19](19-tests-vitest.md) |
| Die Themes ignorieren die Einstellung `prefers-color-scheme`. | Die Akademie hat bewusst Vorrang. | — |

## Review

Bevor du weitermachst, prüfe, ob sich deine App so verhält.

- [ ] Die Wahl einer anderen Akademie auf dem Anmeldebildschirm ändert das **ganze** Erscheinungsbild.
- [ ] Nach der Anmeldung gilt das Theme der Akademie der angemeldeten Person.
- [ ] Beim Abmelden gibt es keinen plötzlichen Farbwechsel, auch nicht nach einem Neuladen.
- [ ] Imperium und Sith lassen sich auch ohne Text unterscheiden.
- [ ] In den dunklen Themes sind auch Scrollbalken und Formularelemente dunkel.
- [ ] Beim Neuladen blitzt keine Seite ohne Theme auf.
- [ ] Keine Komponente prüft die Akademie, um Farben zu wählen.
- [ ] Die Anmeldung als `yoda`, `bane`, `thrawn` und `organa` zeigt vier deutlich verschiedene
      Erscheinungsbilder.
- [ ] Vor der Anmeldung zeigt der Anmeldebildschirm das Jedi-Design, nicht die neutrale Palette.
- [ ] Jede Textfarbe erreicht in allen vier Akademien einen Kontrast von 4,5:1, gemessen statt geschätzt.
- [ ] Du kannst erklären, warum `previewAcademyId` außerhalb der Composable-Funktion steht, während
      `useGradeStats` seinen Zustand darin anlegt.

## Commit

Vier Akademien haben nun ihr eigenes Aussehen. Sichere diesen Stand.

```bash
git add -A && git commit -m "feat: four academy themes via data-academy"
```

## Zum Nachlesen

- [Konzepte: Styling mit Tailwind](../concepts/12-styling-tailwind.md) betrachtet die vier Themes im
  Detail.
- `reference/src/assets/main.css` und `reference/src/composables/useAcademyTheme.ts` zeigen die fertigen
  Fassungen.
- `reference/src/components/emblems/` enthält die vier Wappen.
- [How-to: Akademie-Theme hinzufügen](../how-to/add-an-academy-theme.md).

## Code am Ende dieses Kapitels

<!-- listing:start -->

Snapshot: [`tutorial/steps/18-academy-themes/`](../../steps/18-academy-themes/) — das vollständige Projekt an dieser Stelle.
Mit deinem vergleichen (im Tutorial-Repository ausführen). Das öffnet jede abweichende Datei in VS Codes Diff-Editor, deine links:

```bash
scripts/compare.sh 18
```

Oder im Terminal:

```bash
diff -ru --exclude=node_modules --exclude=.git --exclude=dist --exclude=.devcontainer --exclude='README*' ~/projects/nodejs/my-gradebook tutorial/steps/18-academy-themes
```

**16 neu oder geändert, 0 gelöscht** (★ neu, ✎ geändert):

```text
.vscode/
  extensions.json
public/
  backgrounds/
    empire.jpg ...................      ★ neu  (binär)
    jedi.jpg .....................      ★ neu  (binär)
    rebels.jpg ...................      ★ neu  (binär)
    sith.jpg .....................      ★ neu  (binär)
  favicon.svg
src/
  assets/
    main.css ..................... ✎ geändert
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
      EmpireEmblem.vue ...........      ★ neu
      JediEmblem.vue .............      ★ neu
      RebelEmblem.vue ............      ★ neu
      SithEmblem.vue .............      ★ neu
    AcademyBanner.vue ............ ✎ geändert
    AcademyEmblem.vue ............      ★ neu
    AppNav.vue ................... ✎ geändert
    GradeBadge.vue
    GradeDistributionChart.vue
    GradeInput.vue
    StatTile.vue
  composables/
    useAcademyTheme.ts ...........      ★ neu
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
    LoginView.vue ................ ✎ geändert
    NotFoundView.vue
  App.vue ........................ ✎ geändert
  main.ts
.editorconfig
.gitattributes
.gitignore
.oxlintrc.json
.prettierrc.json
eslint.config.ts
index.html ....................... ✎ geändert
package-lock.json  (generiert)
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

In geänderten Dateien sind neue Zeilen mit `+` (grün) und entfernte mit `-` (rot) markiert; alles andere ist unverändert.

<details><summary><code>public/backgrounds/empire.jpg</code> — neu (binär)</summary>

Binärdatei — kopiere sie aus [`tutorial/steps/18-academy-themes/public/backgrounds/empire.jpg`](../../steps/18-academy-themes/public/backgrounds/empire.jpg).

</details>

<details><summary><code>public/backgrounds/jedi.jpg</code> — neu (binär)</summary>

Binärdatei — kopiere sie aus [`tutorial/steps/18-academy-themes/public/backgrounds/jedi.jpg`](../../steps/18-academy-themes/public/backgrounds/jedi.jpg).

</details>

<details><summary><code>public/backgrounds/rebels.jpg</code> — neu (binär)</summary>

Binärdatei — kopiere sie aus [`tutorial/steps/18-academy-themes/public/backgrounds/rebels.jpg`](../../steps/18-academy-themes/public/backgrounds/rebels.jpg).

</details>

<details><summary><code>public/backgrounds/sith.jpg</code> — neu (binär)</summary>

Binärdatei — kopiere sie aus [`tutorial/steps/18-academy-themes/public/backgrounds/sith.jpg`](../../steps/18-academy-themes/public/backgrounds/sith.jpg).

</details>

<details open><summary><code>src/assets/main.css</code> — geändert</summary>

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

<details><summary><code>src/components/emblems/EmpireEmblem.vue</code> — neu</summary>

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

<details><summary><code>src/components/emblems/JediEmblem.vue</code> — neu</summary>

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

<details><summary><code>src/components/emblems/RebelEmblem.vue</code> — neu</summary>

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

<details><summary><code>src/components/emblems/SithEmblem.vue</code> — neu</summary>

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

<details open><summary><code>src/components/AcademyBanner.vue</code> — geändert</summary>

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

<details><summary><code>src/components/AcademyEmblem.vue</code> — neu</summary>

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

<details open><summary><code>src/components/AppNav.vue</code> — geändert</summary>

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

<details><summary><code>src/composables/useAcademyTheme.ts</code> — neu</summary>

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

<details open><summary><code>src/views/LoginView.vue</code> — geändert</summary>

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

<details open><summary><code>src/App.vue</code> — geändert</summary>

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

<details open><summary><code>index.html</code> — geändert</summary>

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
