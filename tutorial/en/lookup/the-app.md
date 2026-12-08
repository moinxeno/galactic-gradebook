# The app

Facts about the finished app in `reference/`, which is also the state after chapter 21.
The tables are compared with the code by `scripts/check-docs.mjs`.

## Routes

Defined in `reference/src/router/index.ts`. `props: true` hands `:subjectId` to the view as a prop.

<!-- facts: routes -->
| Name | Path | Who | View |
| --- | --- | --- | --- |
| `login` | `/login` | public | `LoginView` |
| `home` | `/` | redirects | — (to the role's start page, or to sign-in) |
| `lecturer-subjects` | `/lecturer/subjects` | instructor | `SubjectListView` |
| `lecturer-grade-entry` | `/lecturer/subjects/:subjectId` | instructor | `GradeEntryView` |
| `student-dashboard` | `/student/grades` | trainee | `DashboardView` |
| `student-subject` | `/student/grades/:subjectId` | trainee | `SubjectMirrorView` |
| `not-found` | `/:pathMatch(.*)*` | public | `NotFoundView` |

| `meta` field | Type | Meaning |
| --- | --- | --- |
| `public` | `boolean` | reachable without signing in |
| `role` | `'lecturer' \| 'student'` | only reachable with this role |

The router module also exports `homeRouteFor(role)` (the start page of a role) and `signOut()`
(navigates to `login`, then ends the session).

## Stores

<!-- facts: stores -->
| Store | Member | Kind | What it is |
| --- | --- | --- | --- |
| `auth` | `currentUserId` | state, persisted | ID of the signed-in person, or `null` |
| `auth` | `error` | state | `'login.failed'` or `null` |
| `auth` | `currentUser` | getter | the person, read from the seed data |
| `auth` | `academy` | getter | that person's academy |
| `auth` | `isAuthenticated` | getter | somebody is signed in |
| `auth` | `role` | getter | `'lecturer'`, `'student'` or `null` |
| `auth` | `isLecturer` | getter | role is instructor |
| `auth` | `isStudent` | getter | role is trainee |
| `auth` | `login` | action | `(username, password) => boolean` |
| `auth` | `logout` | action | ends the session |
| `auth` | `clearError` | action | removes the error |
| `grades` | `book` | state, persisted | subject → trainee → grade or `null` |
| `grades` | `gradedCountBySubject` | getter | subject → number of grades given |
| `grades` | `rosterFor` | function | `(subjectId)`: the trainees of the subject's academy |
| `grades` | `studentCountOf` | function | `(academyId)`: number of trainees |
| `grades` | `gradesForSubject` | function | `(subjectId)`: grades in roster order |
| `grades` | `gradeMapForSubject` | function | `(subjectId)`: a copy as trainee → grade |
| `grades` | `gradesForStudent` | function | `(studentId, academyId)`: subject and grade per subject |
| `grades` | `gradeOf` | function | `(subjectId, studentId)` |
| `grades` | `saveSubject` | action | `(subjectId, draft)`: replaces one subject's grades |
| `grades` | `resetAll` | action | back to the seed state |

## Composables

<!-- facts: composables -->
| Composable | Call | Gives you |
| --- | --- | --- |
| `useAcademyLabels` | `(academyId)` | translated `name`, `shortName`, `motto`, `lecturerLabel`, `gradeLabels`; `studentLabel(count)`, `subjectLabel(count)` |
| `useAcademyTheme` | `()` | nothing; keeps `data-academy` on `<html>` up to date. The same file exports `useAcademyPreview()` → `previewAcademyId` |
| `useGradeStats` | `(grades)` | `grades`, `count`, `total`, `average`, `distribution`, `passRate`, `peak`, `isEmpty`, `isComplete` |
| `useLocalStorage` | `(key, fallback, parse?)` | a `ref` that is read from and written to `localStorage` |
| `useLocale` | `()` | `current` (a `ref`), `available` |
| `useRandomGrades` | `()` | `randomGrade()`, `randomGradesFor(studentIds)` |

## Components

<!-- facts: components -->
| Component | Props | `v-model` | Slots |
| --- | --- | --- | --- |
| `AcademyBanner` | `academy`, `title?`, `subtitle?` | — | — |
| `AcademyEmblem` | `academyId` | — | — |
| `AppNav` | — | — | — |
| `GradeBadge` | `grade`, `highlight?` | — | — |
| `GradeDistributionChart` | `distribution`, `ownGrade?` | — | — |
| `GradeInput` | `label` | `Grade \| null` | — |
| `LanguageSelect` | — | — | — |
| `StatTile` | `label`, `value`, `hint?` | — | — |
| `BaseBadge` | `tone?` | — | default |
| `BaseButton` | `variant?`, `type?`, `block?` | — | default |
| `BaseCard` | `title?`, `subtitle?` | — | default, `header` |
| `BaseDialog` | `title`, `description?` | `boolean` (open) | default |
| `BaseInput` | `label`, `type?`, `placeholder?`, `autocomplete?`, `error?` | `string` | — |
| `BaseTable` | — | — | `head`, default |
| `EmptyState` | `title`, `description?` | — | default |
| `EmpireEmblem` | — | — | — |
| `JediEmblem` | — | — | — |
| `RebelEmblem` | — | — | — |
| `SithEmblem` | — | — | — |

`Base*` and `EmptyState` live in `reference/src/components/base/`, the emblems in
`reference/src/components/emblems/`.

## Domain types

Defined in `reference/src/types/domain.ts`.

| Type | Shape |
| --- | --- |
| `Role` | `'lecturer' \| 'student'` |
| `AcademyId` | `'jedi' \| 'sith' \| 'empire' \| 'rebels'` |
| `Grade` | `1 \| 2 \| 3 \| 4 \| 5`; the list is `GRADES` |
| `Identifiable` | `id` |
| `Academy` | `id` only; its texts are in the locale files |
| `Person` | `id`, `firstName`, `lastName`, `academyId` |
| `Student` | `Person` + `role: 'student'`, `matriculationNumber` |
| `Lecturer` | `Person` + `role: 'lecturer'`, `academicTitle` |
| `User` | `Student \| Lecturer` |
| `Subject` | `id`, `shortName`, `semester`, `ects`, `academyId`; its name is in the locale files |
| `GradeBook` | `Record<SubjectId, Record<StudentId, Grade \| null>>` |

Type guards: `isStudent(user)`, `isLecturer(user)`.

## Seed data and sign-ins

Four academies, each with one instructor, ten trainees and six subjects. Two subjects per academy
start with grades. The username is the last name in lower case without accents; **the password is
the same as the username**.

<!-- facts: logins -->
| Academy | Instructor | Trainees |
| --- | --- | --- |
| Jedi Temple, Coruscant | `yoda` | `tano`, `jarrus`, `offee`, `bridger`, `kestis`, `vos`, `billaba`, `unduli`, `shan`, `sevander` |
| Sith Academy, Korriban | `bane` | `maul`, `ventress`, `opress`, `zannah`, `talon`, `nihilus`, `malgus`, `sadow`, `kun`, `suduri` |
| Imperial Academy, Carida | `thrawn` | `ree`, `kyrell`, `versio`, `hask`, `meeko`, `kallus`, `piett`, `veers`, `eclipse`, `sloane` |
| Alliance Base, Yavin IV | `organa` | `antilles`, `syndulla`, `wren`, `erso`, `andor`, `rook`, `darklighter`, `orrelios`, `dameron`, `sabe` |

## Storage keys

`localStorage` keys, all JSON.

<!-- facts: storage -->
| Key | Content | Written by |
| --- | --- | --- |
| `gradebook.session` | the signed-in person's ID or `null` | auth store |
| `gradebook.grades` | the grade book | grades store |
| `gradebook.locale` | language code | `useLocale` |

## Locale keys

One file per language in `reference/src/i18n/locales/`. Top-level keys:

| Key | For |
| --- | --- |
| `_name` | the language's own name, shown in the picker |
| `app`, `nav`, `login` | application title, navigation, sign-in screen |
| `lecturer`, `student` | the views of each role |
| `grades`, `table`, `subject`, `common` | shared wording |
| `academies.<id>` | everything an academy calls things, including grade labels |
| `subjects.<id>` | subject names |
