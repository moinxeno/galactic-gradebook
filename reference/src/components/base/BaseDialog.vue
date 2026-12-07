<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * A modal window built on the native <dialog> element.
 *
 * `showModal()` brings three things you'd otherwise rebuild by hand:
 *   - a focus trap (Tab stays inside the window)
 *   - Escape to close
 *   - the dimmed backdrop, styled through ::backdrop
 *
 * So no home-made overlay here: the browser has been able to do this for ages.
 */
const open = defineModel<boolean>({ required: true })

defineProps<{
  title: string
  description?: string
}>()

const { t } = useI18n()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(open, (isOpen) => {
  const element = dialog.value
  if (element === null) return

  if (isOpen) {
    element.showModal()
  } else if (element.open) {
    // The `open` check prevents an endless loop: close() fires `close`, the
    // handler sets the model to false, which triggers this watcher again.
    element.close()
  }
})
</script>

<template>
  <!--
    @close is not optional. Escape closes the window natively, without Vue
    noticing - without this handler the model would stay `true`, and a second
    click on the button would do nothing.

    @click.self closes on a click on the backdrop: the <dialog> itself fills
    the whole area, `.self` tells it apart from the content.

    `m-auto` is not optional either: browsers centre a modal <dialog> through
    `margin: auto`. Tailwind's preflight sets `margin: 0` on everything -
    without m-auto the window sticks to the top left corner.
  -->
  <dialog
    ref="dialog"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] rounded-card bg-surface p-0 shadow-xl backdrop:bg-black/60"
    :aria-label="title"
    @close="open = false"
    @click.self="open = false"
  >
    <header class="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div class="min-w-0">
        <h2 class="text-base font-semibold">{{ title }}</h2>
        <p v-if="description" class="mt-0.5 text-sm text-ink-soft">{{ description }}</p>
      </div>
      <button
        type="button"
        class="-mr-1 shrink-0 rounded-card px-2 py-1 text-xl leading-none text-ink-soft hover:bg-surface-2"
        :aria-label="t('common.close')"
        @click="open = false"
      >
        ×
      </button>
    </header>

    <!-- With many entries the content scrolls, not the page behind it. -->
    <div class="max-h-[60vh] overflow-y-auto p-5">
      <slot />
    </div>
  </dialog>
</template>
