# 08 — Pinia: Zustand über Komponenten hinweg

> **Baust du Schritt für Schritt mit?** Diese Seite gehört zu den Build-Kapiteln
> [08](../build/08-auth-store.md), [09](../build/09-router-guards.md) und
> [10](../build/10-grades-store-und-draft.md) — dort steht, wann du was davon brauchst.

Diese Seite erklärt, wo Zustand lebt, den mehrere Komponenten brauchen: Anmeldung und
Notenmatrix liegen in Pinia-Stores.

## Wozu ein Store

Wer angemeldet ist — und **zu welcher Akademie** die Person gehört — brauchen die Navigation,
der Router-Guard, beide Ansichten und das Theming. Über Props
durch drei Ebenen zu reichen wäre mühsam („Prop Drilling“), und der Router-Guard ist gar keine
Komponente — er kommt an Props überhaupt nicht heran.

Ein Store ist Zustand, der außerhalb des Komponentenbaums lebt.

**Wann ein Store, wann ein Composable?**

| | |
| --- | --- |
| **Store** | Es gibt genau **eine** Instanz für die ganze App. Anmeldung, Notenmatrix. |
| **Composable** | Jeder Aufruf erzeugt eine **eigene** Instanz. Statistik zu *dieser* Liste, ein Formularzustand. |

Beides ist dieselbe Technik — ein Store ist ein Composable, das Pinia für dich einmalig hält.

## Wo Pinia registriert wird

Pinia kommt in [Kapitel 08](../build/08-auth-store.md), wenn zum ersten Mal zwei Komponenten
denselben State brauchen. `main.ts` registriert es einmal, **vor** dem Router, weil ein
Route-Guard einen Store benutzen darf:

<!-- from: reference/src/main.ts -->
```ts
// main.ts
import { createPinia } from 'pinia'
app.use(createPinia())
```

## Ein Setup-Store

<!-- from: steps/08-auth-store/src/stores/auth.ts -->
```ts
// src/stores/auth.ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
…

export const useAuthStore = defineStore('auth', () => {
  const currentUserId = ref<string | null>(null)   // State
  const error = ref<string | null>(null)

  const currentUser = computed<User | null>(() => {   // Getter
    if (currentUserId.value === null) return null
    return users.find((user) => user.id === currentUserId.value) ?? null
  })
  …
  const isLecturer = computed(() => role.value === 'lecturer')
  …

  function login(username: string, password: string): boolean {   // Action
    …
  }
  …

  return { currentUserId, currentUser, error, isLecturer, login, … }
})
```

Die Funktion ist aufgebaut wie ein `<script setup>`: `ref` ist Zustand, `computed` sind
abgeleitete Werte, normale Funktionen sind Aktionen. Was du zurückgibst, ist von außen
sichtbar — der Rest bleibt privat.

Der erste Parameter (`'auth'`) ist die ID des Stores; sie muss eindeutig sein.

> **Anders als du es kennst**
> `useAuthStore()` erzeugt nicht jedes Mal einen neuen Store. Der erste Aufruf legt ihn an,
> jeder weitere gibt denselben zurück. Du darfst ihn also in jeder Komponente aufrufen, ohne
> etwas herumzureichen.

## `storeToRefs` — die wichtigste Falle

<!-- example -->
```ts
const auth = useAuthStore()

// FALSCH: die Reaktivität ist weg
const { currentUser, isLecturer } = auth

// RICHTIG
const { currentUser, isLecturer } = storeToRefs(auth)

// Funktionen dagegen darf man direkt herausnehmen
const { login, logout } = auth
```

Beim gewöhnlichen Destrukturieren holst du den **aktuellen Wert** heraus. Die Verbindung zum
Store ist damit gekappt: die Navigation zeigt weiter „nicht angemeldet“, obwohl der Login
längst durch ist. `storeToRefs` gibt dir stattdessen `ref`s, die verbunden bleiben.

Alternativ einfach `auth.currentUser` im Template schreiben — der Zugriff über das
Store-Objekt bleibt immer reaktiv.

## Der Auth-Store dieser App

<!-- from: reference/src/stores/auth.ts -->
```ts
function login(username: string, password: string): boolean {
  const normalized = toUsername(username)
  // users enthaelt ALLE Personen aller Akademien - deshalb muessen die
  // Nachnamen akademieuebergreifend eindeutig sein (siehe Domänenmodell).
  const match = users.find((user) => toUsername(user.lastName) === normalized)

  if (match === undefined || toUsername(password) !== normalized) {
    error.value = 'login.failed'
    return false
  }

  currentUserId.value = match.id
  error.value = null
  return true
}
```

Fünf Punkte:

**`toUsername` auf beiden Seiten.** Damit funktioniert `Sabé`, `sabé` und `sabe`
gleichermaßen.

**Rückgabewert `boolean` statt `throw`.** Ein falsches Passwort ist ein normaler Ablauf, keine
Ausnahmesituation. Ausnahmen sind für Dinge, mit denen der Aufrufer nicht rechnen kann.

**Dieselbe Meldung für „Benutzer unbekannt“ und „Passwort falsch“.** Sonst verrät die
Anwendung, welche Konten existieren. Hier ist das ohne Belang, in echten Anmeldungen ist es
ein Grundprinzip — und es kostet nichts, es sich anzugewöhnen.

**Ein Meldungsschlüssel, kein Satz.** Der Store bleibt frei von jeder einzelnen Sprache; die
View übersetzt den Schlüssel mit `t(error)` (siehe [Mehrsprachigkeit](15-mehrsprachigkeit.md)).
Bis Kapitel 21 steht dort der englische Satz selbst.

**Nur die ID im Zustand.** Das User-Objekt *und* die Akademie — der Dreh- und Angelpunkt der App,
aus dem folgt, was sichtbar ist, wie die Dinge heißen und welches Design gilt — werden bei jedem
Zugriff frisch aus den Stammdaten abgeleitet. Persistierte man sie, hätte man drei Quellen der Wahrheit, die
nach jeder Datenänderung auseinanderlaufen.

> Das ist **keine** Authentifizierung. Benutzername und Passwort sind identisch, und geprüft
> wird im Browser — jeder kann in den DevTools den Store ändern. Für eine Lernanwendung ohne
> Backend ist das in Ordnung; sobald echte Daten im Spiel sind, gehört die Prüfung auf den
> Server und das Passwort in einen Hash.

## Der Noten-Store

<!-- from: reference/src/stores/grades.ts -->
```ts
export const useGradesStore = defineStore('grades', () => {
  const book = useLocalStorage<GradeBook>(GRADES_KEY, createGradeBook(), mergeWithSeed)

  /**
   * Die Lernenden, die zu einem Fach gehören. Genau EIN Ort, an dem
   * "welches Fach gehört zu welcher Akademie" steht.
   */
  function rosterFor(subjectId: SubjectId): readonly Student[] {
    const subject = subjects.byId(subjectId)
    return subject === undefined ? [] : studentsOf(subject.academyId)
  }

  function gradesForSubject(subjectId: SubjectId): (Grade | null)[] {
    const row = book.value[subjectId] ?? {}
    return rosterFor(subjectId).map((student) => row[student.id] ?? null)
  }
  …

  function saveSubject(subjectId: SubjectId, draft: Record<StudentId, Grade | null>): void {
    const row: Record<StudentId, Grade | null> = {}
    for (const student of rosterFor(subjectId)) {
      const value = draft[student.id]
      row[student.id] = isGrade(value) ? value : null
    }
    book.value = { ...book.value, [subjectId]: row }
  }
  …
})
```

**`useLocalStorage` ist ein `ref`, das einen Reload übersteht** ([Composables](09-composables.md)).
Bis Kapitel 11 steht hier ein einfaches `ref(createGradeBook())`.

**`rosterFor` an genau einer Stelle.** Jede Funktion des Stores, die die Lernenden eines Fachs
braucht, geht hier durch. Stünde die Abbildung Fach → Akademie an vier Stellen, wäre die vergessene die
Sicherheitslücke.

**Ein Aufruf für ein ganzes Fach**, nicht fünfzehn einzelne Setter. Das Formular arbeitet auf
einem lokalen Entwurf und übergibt ihn beim Speichern in einem Stück — ein Schreibvorgang, ein
Rendern, später auch genau ein Schreiben in den `localStorage`.

**`isGrade(value) ? value : null`** ist die Grenzkontrolle des Stores. Egal, was das Formular
hereinreicht: im Store landen nur gültige Werte.

**`book.value = { ...book.value, [subjectId]: row }`** statt
`book.value[subjectId] = row`. Beides funktioniert in Vue; die Zuweisung eines neuen Objekts
ist aber eindeutiger und spielt gut mit dem `watch` zusammen, der in
[Composables](09-composables.md) für die Persistenz sorgt.

## Store in einer Komponente

Die Navigation liest aus dem Store und meldet über den Router ab. `signOut` verlässt zuerst die
Seite und beendet dann die Sitzung, damit eine View mit ungespeicherter Arbeit noch fragen kann
(siehe [Router](07-router.md)).

<!-- from: reference/src/components/AppNav.vue -->
```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
…
import { signOut } from '@/router'
import { useAuthStore } from '@/stores/auth'
…

const auth = useAuthStore()
const { currentUser, academy, isLecturer } = storeToRefs(auth)
…
</script>

<template>
  …
  {{ t('nav.greeting', { name: currentUser.firstName }) }}
  …
  <BaseButton v-if="currentUser" variant="ghost" @click="signOut">
    {{ t('nav.signOut') }}
  </BaseButton>
  …
</template>
```

**Symptome und Ursachen:** [Fehlerbilder → Pinia](../nachschlagen/fehlerbilder.md#pinia)

## In der Referenz

- `reference/src/stores/auth.ts`, `reference/src/stores/grades.ts`
- `reference/src/views/LoginView.vue`, `reference/src/components/AppNav.vue`
- `reference/src/stores/__tests__/auth.spec.ts` — beschreibt das erwartete Verhalten präzise
