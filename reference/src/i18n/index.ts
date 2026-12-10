import { createI18n, type LocaleMessages, type VueMessageType } from 'vue-i18n'

/**
 * Internationalisation.
 *
 * The central design decision: **locale files are found, not listed.** A new
 * language is exactly one file in `locales/` - no import, no entry in a list,
 * no code change.
 *
 * `import.meta.glob` is a Vite feature: it resolves the pattern at build time
 * and writes the imports itself. `eager: true` means the files go straight
 * into the bundle instead of being loaded later - for a few small JSON files
 * that's the simpler choice.
 */
const modules = import.meta.glob<{ default: LocaleFile }>('./locales/*.json', {
  eager: true,
})

/** The shape of a locale file, as far as the code needs to know it. */
export interface LocaleFile {
  /** The language's display name - it lives IN the file, see below. */
  _name: string
  [key: string]: unknown
}

export const DEFAULT_LOCALE = 'en'

function localeFromPath(path: string): string {
  // './locales/de.json' -> 'de'
  return path.slice(path.lastIndexOf('/') + 1, -'.json'.length)
}

const messages = Object.fromEntries(
  Object.entries(modules).map(([path, module]) => [localeFromPath(path), module.default]),
)

/**
 * The list for the language menu - derived, not maintained.
 *
 * The display name comes from `_name` in the file itself. Were it in a
 * separate list here in the code, that would be exactly the second place
 * you forget when adding a language.
 */
export const AVAILABLE_LOCALES = Object.entries(messages)
  .map(([code, message]) => ({ code, name: (message as LocaleFile)._name }))
  .sort((a, b) => a.name.localeCompare(b.name))

/**
 * `createI18n<false>` keeps the typing loose. Otherwise vue-i18n derives a
 * fixed schema from the first locale file and then demands exactly those
 * locale codes - which can't work when the files are only found at build time.
 */
export const i18n = createI18n<false>({
  // Composition API instead of the old Options API flavour.
  legacy: false,
  locale: DEFAULT_LOCALE,
  // A missing translation shows the English text instead of the raw key.
  fallbackLocale: DEFAULT_LOCALE,
  messages: messages as Record<string, LocaleMessages<VueMessageType>>,
})

export function isSupportedLocale(value: unknown): value is string {
  return typeof value === 'string' && Object.hasOwn(messages, value)
}
