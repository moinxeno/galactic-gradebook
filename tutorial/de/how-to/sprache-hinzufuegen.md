# Sprache hinzufügen

**Ziel:** eine dritte Sprache für die App, ohne Code anzufassen.

## Bevor du anfängst

Kapitel 21 ist erledigt, oder du arbeitest in `reference/`. Du brauchst das zweibuchstabige Kürzel
der Sprache; die Schritte nehmen `fr`.

## Schritte

1. Die englische Datei kopieren:

   ```bash
   cp src/i18n/locales/en.json src/i18n/locales/fr.json
   ```

2. `_name` auf den Namen der Sprache in ihr selbst setzen, zum Beispiel `"Français"`. Den zeigt
   die Sprachauswahl.
3. Die Werte übersetzen. Schlüssel und Platzhalter wie `{name}` bleiben, wie sie sind. Wo ein Wert
   die Form `"eins | viele"` hat, gib beide Formen an.
4. Die Tests ausführen:

   ```bash
   npm run test:unit -- locales
   ```

   Ein fehlschlagender Test nennt die Schlüssel, die in deiner Datei fehlen (`missing`) oder zu
   viel sind (`extra`).

## Prüfen

App starten: die neue Sprache steht in der Auswahl, auch auf dem Anmeldebildschirm, und die Wahl
übersteht einen Reload.

## Siehe auch

- [Mehrsprachigkeit](../konzepte/15-mehrsprachigkeit.md): wie die Dateien gefunden werden und was übersetzt wird
- [Die App → Schlüssel der Sprachdateien](../nachschlagen/die-app.md#schlüssel-der-sprachdateien)
