import { ref, watch, type Ref } from 'vue'

/**
 * A `ref` that mirrors itself into localStorage.
 *
 * The type parameter `<T>` makes the composable universal: the return type
 * follows from whatever you pass in as the fallback.
 *
 *   const token = useLocalStorage<string | null>('session', null)  // Ref<string | null>
 *   const book  = useLocalStorage('grades', createGradeBook())     // Ref<GradeBook>
 *
 * `parse` is optional and checks stored data or merges it with new fields -
 * localStorage is persistent, but your data model changes over time.
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (raw: unknown, fallback: T) => T = (raw) => raw as T,
): Ref<T> {
  const initial = readFromStorage(key)
  const state = ref(initial === undefined ? fallback : parse(initial, fallback)) as Ref<T>

  // `deep: true`, because with nested objects (the grade book) only a swap of
  // the whole reference would be reported otherwise, not a change to a single
  // entry.
  watch(
    state,
    (value) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // Private mode or a full quota: persistence is a convenience here,
        // not a requirement - the app keeps running without it.
      }
    },
    { deep: true },
  )

  return state
}

/**
 * `undefined` means "nothing usable stored".
 * The try/catch is not optional: a half-written or hand-edited entry makes
 * `JSON.parse` throw and would otherwise take down the app on startup.
 */
function readFromStorage(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}
