<script setup lang="ts">
/**
 * A button with a few fixed variants.
 *
 * The point of a base component like this: the design decisions (colors,
 * spacing, focus ring) live here exactly once, not 40 times as a chain of
 * utility classes in the views.
 *
 * Anything not declared as a prop (`disabled`, `aria-*`, `@click`, ...) falls through to
 * the root element on its own - "attribute fallthrough".
 */
type Variant = 'primary' | 'secondary' | 'ghost'

const {
  variant = 'primary',
  type = 'button',
  block = false,
} = defineProps<{
  variant?: Variant
  type?: 'button' | 'submit' | 'reset'
  block?: boolean
}>()

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700',
  secondary: 'bg-surface text-ink ring-1 ring-line hover:bg-surface-2',
  ghost: 'text-ink-soft hover:bg-surface-2',
}
</script>

<template>
  <button
    :type="type"
    class="inline-flex items-center justify-center gap-2 rounded-card px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    :class="[VARIANT_CLASSES[variant], block && 'w-full']"
  >
    <!-- The default slot makes the button universal: text, icon + text, anything. -->
    <slot />
  </button>
</template>
