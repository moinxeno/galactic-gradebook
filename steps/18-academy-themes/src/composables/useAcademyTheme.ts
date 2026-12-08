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
