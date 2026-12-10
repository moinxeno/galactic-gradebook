# Add a language

**Goal:** a third language for the app, without touching any code.

## Before you start

Chapter 21 is done, or you work in `reference/`. You need the language's two-letter code; the
steps use `fr`.

## Steps

1. Copy the English file:

   ```bash
   cp src/i18n/locales/en.json src/i18n/locales/fr.json
   ```

2. Set `_name` to the language's own name, for example `"Français"`. It is what the language
   picker shows.
3. Translate the values. Leave the keys and the placeholders such as `{name}` as they are. Where a
   value has the form `"one | many"`, give both forms.
4. Run the tests:

   ```bash
   npm run test:unit -- locales
   ```

   A failing test lists the keys that are `missing` or `extra` in your file.

## Check

Start the app: the new language appears in the picker, also on the sign-in screen, and the choice
survives a reload.

## See also

- [Internationalisation](../concepts/15-i18n.md): how the files are found and what is translated
- [The app → Locale keys](../lookup/the-app.md#locale-keys)
