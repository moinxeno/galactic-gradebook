# Die App

Fakten zur fertigen App in `reference/`, zugleich der Stand nach Kapitel 21. Die Tabellen werden
von `scripts/check-docs.mjs` mit dem Code verglichen.

## Routen

Definiert in `reference/src/router/index.ts`. `props: true` reicht `:subjectId` als Prop an die
View weiter.

<!-- facts: routes -->
| Name | Pfad | Wer | View |
| --- | --- | --- | --- |
| `login` | `/login` | öffentlich | `LoginView` |
| `home` | `/` | leitet weiter | — (zur Startseite der Rolle oder zur Anmeldung) |
| `lecturer-subjects` | `/lecturer/subjects` | Lehrende | `SubjectListView` |
| `lecturer-grade-entry` | `/lecturer/subjects/:subjectId` | Lehrende | `GradeEntryView` |
| `student-dashboard` | `/student/grades` | Lernende | `DashboardView` |
| `student-subject` | `/student/grades/:subjectId` | Lernende | `SubjectMirrorView` |
| `not-found` | `/:pathMatch(.*)*` | öffentlich | `NotFoundView` |

| `meta`-Feld | Typ | Bedeutung |
| --- | --- | --- |
| `public` | `boolean` | ohne Anmeldung erreichbar |
| `role` | `'lecturer' \| 'student'` | nur mit dieser Rolle erreichbar |

Das Router-Modul exportiert außerdem `homeRouteFor(role)` (die Startseite einer Rolle) und
`signOut()` (navigiert zu `login` und beendet dann die Sitzung).

## Stores

<!-- facts: stores -->
| Store | Mitglied | Art | Was es ist |
| --- | --- | --- | --- |
| `auth` | `currentUserId` | State, persistiert | ID der angemeldeten Person oder `null` |
| `auth` | `error` | State | `'login.failed'` oder `null` |
| `auth` | `currentUser` | Getter | die Person, aus den Stammdaten gelesen |
| `auth` | `academy` | Getter | ihre Akademie |
| `auth` | `isAuthenticated` | Getter | jemand ist angemeldet |
| `auth` | `role` | Getter | `'lecturer'`, `'student'` oder `null` |
| `auth` | `isLecturer` | Getter | die Rolle ist Lehrende |
| `auth` | `isStudent` | Getter | die Rolle ist Lernende |
| `auth` | `login` | Action | `(username, password) => boolean` |
| `auth` | `logout` | Action | beendet die Sitzung |
| `auth` | `clearError` | Action | entfernt den Fehler |
| `grades` | `book` | State, persistiert | Fach → Person → Note oder `null` |
| `grades` | `gradedCountBySubject` | Getter | Fach → Anzahl vergebener Noten |
| `grades` | `rosterFor` | Funktion | `(subjectId)`: die Lernenden der Akademie des Fachs |
| `grades` | `studentCountOf` | Funktion | `(academyId)`: Anzahl der Lernenden |
| `grades` | `gradesForSubject` | Funktion | `(subjectId)`: Noten in Listenreihenfolge |
| `grades` | `gradeMapForSubject` | Funktion | `(subjectId)`: eine Kopie als Person → Note |
| `grades` | `gradesForStudent` | Funktion | `(studentId, academyId)`: Fach und Note je Fach |
| `grades` | `gradeOf` | Funktion | `(subjectId, studentId)` |
| `grades` | `saveSubject` | Action | `(subjectId, draft)`: ersetzt die Noten eines Fachs |
| `grades` | `resetAll` | Action | zurück auf den Auslieferungsstand |

## Composables

<!-- facts: composables -->
| Composable | Aufruf | Liefert |
| --- | --- | --- |
| `useAcademyLabels` | `(academyId)` | übersetzt `name`, `shortName`, `motto`, `lecturerLabel`, `gradeLabels`; `studentLabel(count)`, `subjectLabel(count)` |
| `useAcademyTheme` | `()` | nichts; hält `data-academy` an `<html>` aktuell. Dieselbe Datei exportiert `useAcademyPreview()` → `previewAcademyId` |
| `useGradeStats` | `(grades)` | `grades`, `count`, `total`, `average`, `distribution`, `passRate`, `peak`, `isEmpty`, `isComplete` |
| `useLocalStorage` | `(key, fallback, parse?)` | ein `ref`, das aus `localStorage` gelesen und dorthin geschrieben wird |
| `useLocale` | `()` | `current` (ein `ref`), `available` |
| `useRandomGrades` | `()` | `randomGrade()`, `randomGradesFor(studentIds)` |

## Komponenten

<!-- facts: components -->
| Komponente | Props | `v-model` | Slots |
| --- | --- | --- | --- |
| `AcademyBanner` | `academy`, `title?`, `subtitle?` | — | — |
| `AcademyEmblem` | `academyId` | — | — |
| `AppNav` | — | — | — |
| `GradeBadge` | `grade`, `highlight?` | — | — |
| `GradeDistributionChart` | `distribution`, `ownGrade?` | — | — |
| `GradeInput` | `label` | `Grade \| null` | — |
| `LanguageSelect` | — | — | — |
| `StatTile` | `label`, `value`, `hint?` | — | — |
| `BaseBadge` | `tone?` | — | Standard |
| `BaseButton` | `variant?`, `type?`, `block?` | — | Standard |
| `BaseCard` | `title?`, `subtitle?` | — | Standard, `header` |
| `BaseDialog` | `title`, `description?` | `boolean` (offen) | Standard |
| `BaseInput` | `label`, `type?`, `placeholder?`, `autocomplete?`, `error?` | `string` | — |
| `BaseTable` | — | — | `head`, Standard |
| `EmptyState` | `title`, `description?` | — | Standard |
| `EmpireEmblem` | — | — | — |
| `JediEmblem` | — | — | — |
| `RebelEmblem` | — | — | — |
| `SithEmblem` | — | — | — |

`Base*` und `EmptyState` liegen in `reference/src/components/base/`, die Wappen in
`reference/src/components/emblems/`.

## Typen der Domäne

Definiert in `reference/src/types/domain.ts`.

| Typ | Form |
| --- | --- |
| `Role` | `'lecturer' \| 'student'` |
| `AcademyId` | `'jedi' \| 'sith' \| 'empire' \| 'rebels'` |
| `Grade` | `1 \| 2 \| 3 \| 4 \| 5`; die Liste ist `GRADES` |
| `Identifiable` | `id` |
| `Academy` | nur `id`; die Texte stehen in den Sprachdateien |
| `Person` | `id`, `firstName`, `lastName`, `academyId` |
| `Student` | `Person` + `role: 'student'`, `matriculationNumber` |
| `Lecturer` | `Person` + `role: 'lecturer'`, `academicTitle` |
| `User` | `Student \| Lecturer` |
| `Subject` | `id`, `shortName`, `semester`, `ects`, `academyId`; der Name steht in den Sprachdateien |
| `GradeBook` | `Record<SubjectId, Record<StudentId, Grade \| null>>` |

Type Guards: `isStudent(user)`, `isLecturer(user)`.

## Stammdaten und Logins

Vier Akademien, jede mit einer lehrenden Person, zehn Lernenden und sechs Fächern. Zwei Fächer je
Akademie sind zu Beginn benotet. Der Benutzername ist der Nachname in Kleinbuchstaben ohne
Akzente; **das Passwort ist gleich dem Benutzernamen**.

<!-- facts: logins -->
| Akademie | Lehrende | Lernende |
| --- | --- | --- |
| Jedi-Tempel Coruscant | `yoda` | `tano`, `jarrus`, `offee`, `bridger`, `kestis`, `vos`, `billaba`, `unduli`, `shan`, `sevander` |
| Sith-Akademie Korriban | `bane` | `maul`, `ventress`, `opress`, `zannah`, `talon`, `nihilus`, `malgus`, `sadow`, `kun`, `suduri` |
| Imperiale Akademie Carida | `thrawn` | `ree`, `kyrell`, `versio`, `hask`, `meeko`, `kallus`, `piett`, `veers`, `eclipse`, `sloane` |
| Allianz-Basis Yavin IV | `organa` | `antilles`, `syndulla`, `wren`, `erso`, `andor`, `rook`, `darklighter`, `orrelios`, `dameron`, `sabe` |

## Speicherschlüssel

Schlüssel in `localStorage`, alle als JSON.

<!-- facts: storage -->
| Schlüssel | Inhalt | Geschrieben von |
| --- | --- | --- |
| `gradebook.session` | ID der angemeldeten Person oder `null` | Auth-Store |
| `gradebook.grades` | das Notenbuch | Grades-Store |
| `gradebook.locale` | Sprachkürzel | `useLocale` |

## Schlüssel der Sprachdateien

Eine Datei je Sprache in `reference/src/i18n/locales/`. Schlüssel der obersten Ebene:

| Schlüssel | Wofür |
| --- | --- |
| `_name` | der Name der Sprache in ihr selbst, steht in der Sprachauswahl |
| `app`, `nav`, `login` | Anwendungstitel, Navigation, Anmeldebildschirm |
| `lecturer`, `student` | die Views der beiden Rollen |
| `grades`, `table`, `subject`, `common` | gemeinsame Formulierungen |
| `academies.<id>` | alles, wie eine Akademie die Dinge nennt, samt Notenlabels |
| `subjects.<id>` | Fachnamen |
