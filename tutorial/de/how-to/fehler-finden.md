# Einen Fehler finden

**Ziel:** vom Symptom zu der Zeile kommen, die es verursacht.

## Bevor du anfängst

Der Dev-Server läuft, und die Entwicklerwerkzeuge des Browsers sind offen.

## Schritte

1. Die Zeile wählen, die zu dem passt, was du siehst, und dort zuerst nachsehen:

   | Symptom | Hier zuerst nachsehen |
   | --- | --- |
   | Rotes Overlay über der Seite | das Overlay — es nennt Datei und Zeile |
   | Weiße Seite, kein Overlay | Browser-Konsole (`Cmd+Option+I` → *Console*) |
   | Die Seite steht, aber ein Wert ist falsch | Vue DevTools → Zustand der Komponente |
   | Wert in den DevTools richtig, auf dem Bildschirm falsch | das Template — Tippfehler, fehlendes `.value` im Skript |
   | Klicken tut nichts | Konsole auf Fehler, dann ein Breakpoint im Handler |
   | Die Navigation führt woandershin | Vue DevTools → *Router*, dann ein Breakpoint im Guard |
   | `npm run type-check` schlägt fehl | der erste Fehler, nicht der letzte — spätere sind oft Folgefehler |

2. Um im eigenen Code anzuhalten, öffne die `.vue`-Datei im Tab *Sources* mit `Cmd+P` und setze
   einen Breakpoint, oder schreib `debugger` in den Code und nimm es danach wieder heraus.
3. Das Symptom in den [Fehlerbildern](../nachschlagen/fehlerbilder.md) nachschlagen.
4. Hängst du in einem Kapitel fest? [Mit einem Snapshot vergleichen](mit-snapshot-vergleichen.md).

## Prüfen

Du kannst die Zeile nennen und sagen, warum sie das Symptom erzeugt, bevor du sie änderst.

## Siehe auch

- [Debugging](../konzepte/17-debugging.md): was welches Werkzeug zeigt und warum
