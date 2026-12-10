/** Umlauts must be replaced before the accent normalisation - "ü" would become "u". */
const GERMAN_REPLACEMENTS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
}

/**
 * Turns a last name into the login name.
 *
 *   toUsername('Müller')  -> 'mueller'
 *   toUsername('Groß')    -> 'gross'
 *   toUsername("O'Brien") -> 'obrien'
 *
 * Why the two steps:
 * 1. Replace the German special cases explicitly (ü -> ue, not u).
 * 2. `normalize('NFD')` splits the remaining accented letters into base letter
 *    plus combining mark (é -> e + ´), then the accent range U+0300..U+036F is
 *    thrown away.
 */
export function toUsername(lastName: string): string {
  return lastName
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => GERMAN_REPLACEMENTS[char] ?? char)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/**
 * The full name for display: "Ahsoka Tano".
 *
 * Not everyone has two names. Yoda and Maul carry the same first and last
 * name in the master data, because the data model demands both - without
 * this check the UI would read "Yoda Yoda".
 *
 * That's not a Star Wars quirk: mononyms exist in the real world just as well,
 * and assumptions about names are one of the most common sources of bugs.
 */
export function fullName(person: { firstName: string; lastName: string }): string {
  if (person.firstName === person.lastName) return person.lastName
  return `${person.firstName} ${person.lastName}`
}
