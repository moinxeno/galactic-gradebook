# Akademie-Theme hinzufügen

**Ziel:** einer Akademie ein eigenes Aussehen geben oder das vorhandene ändern.

## Bevor du anfängst

Kapitel 18 ist erledigt, oder du arbeitest in `reference/`. Ein Theme ist ein Block von CSS Custom
Properties, der gilt, solange `<html data-academy="…">` diese Akademie nennt.

## Schritte

1. `src/assets/main.css` öffnen und den Block der Akademie suchen, `[data-academy='<id>']`.
2. Die Properties setzen. Jedes Theme definiert denselben Satz:

   | Property | Wofür |
   | --- | --- |
   | `--color-brand-50` … `--color-brand-700` | die Markenfarbe; `600` trägt weiße Schrift |
   | `--color-surface`, `--color-surface-2` | Hintergründe |
   | `--color-line` | Rahmen |
   | `--color-ink`, `--color-ink-soft` | Schrift |
   | `--color-link` | Linktext auf der Fläche |
   | `--color-ok`, `--color-warn` | Statusfarben |
   | `--radius-card`, `--font-display`, `--tracking-display` | Form und Typografie |

3. Ein dunkles Theme gehört außerdem in die Regel `color-scheme: dark` unter den Blöcken, damit
   Scrollbalken und Formularfelder dunkel werden.
4. Das Bannerbild `public/backgrounds/<id>.jpg` ersetzen, wenn du ein anderes willst.
5. Den Kontrast von Links und Statusfarben gegen die Fläche messen. Mindestens 4,5:1; das Snippet
   für die Browser-Konsole steht unter
   [Styling mit Tailwind](../konzepte/12-styling-tailwind.md#warum---color-link-getrennt-von---color-brand-600-sein-muss).

## Eine ganz neue Akademie ergänzen

Ein Theme allein erzeugt keine Akademie. Erweitere zuerst `AcademyId` in `src/types/domain.ts`.
Die Typprüfung zeigt dann auf die Wappen-Zuordnung in `AcademyEmblem.vue`. Den Rest kann sie nicht
wissen: `src/data/academies.ts`, eine lehrende Person, Lernende und Fächer in `src/data/`, die
Texte unter `academies.<id>` und `subjects.<id>` in **jeder** Sprachdatei, den CSS-Block, das
Bannerbild und die Zahlen in `src/data/__tests__/academies.spec.ts`.

## Prüfen

Die Akademie auf dem Anmeldebildschirm wählen: Fläche, Form und Schrift ändern sich, nicht nur die
Akzentfarbe. Anmelden und neu laden: das Theme wird wieder angewendet.

## Siehe auch

- [Styling mit Tailwind](../konzepte/12-styling-tailwind.md): Tokens und das Attribut
- [Fehlerbilder → Styling](../nachschlagen/fehlerbilder.md#styling)
