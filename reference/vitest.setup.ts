import { config } from '@vue/test-utils'
import { i18n } from './src/i18n'

/**
 * Closing gaps in the test environment.
 *
 * jsdom is not a browser. It reproduces the DOM very closely, but not
 * completely - `<dialog>` is one of the gaps: `showModal()` and `close()`
 * simply don't exist.
 *
 * What matters is WHERE you fix something like this: here, in the test
 * environment. The component itself gets no special treatment - otherwise the
 * production code would carry ballast for a problem that only exists in tests.
 */
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }

  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
    this.open = false
    if (returnValue !== undefined) this.returnValue = returnValue
    // The real <dialog> fires `close`. Without this event there would be no way
    // to test that the component reports the state back.
    this.dispatchEvent(new Event('close'))
  }
}

/**
 * Components call `useI18n()`. Without the plugin installed that throws on
 * mount - so it's provided once, globally, here instead of in every test.
 */
config.global.plugins = [...(config.global.plugins ?? []), i18n]
