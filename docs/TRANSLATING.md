# Translating TTRP Helper

Choose **Settings → Language** to switch languages. English and Spanish ship
with the app. The choice is saved on this device and works offline. If the
saved language is no longer registered, the app starts in English.

## Translate a ruleset field

You can do this in a JSON pack without changing the app. Keep the field's
`id` stable, supply a default `label`, and add translations under `labels`:

```json
{
  "id": "homeland",
  "type": "text",
  "initial": "",
  "label": "Homeland",
  "labels": { "es": "Tierra natal" }
}
```

The sheet uses the exact selected locale ID when available and `label`
otherwise. Adding a field translation doesn't add a language to Settings.
Existing characters retain their own copy of the pack; test changes with a
new character.

## Contribute an app language

UI dictionaries are bundled with the app and go through code review. Use
[`en.ts`](../src/i18n/en.ts) for the available keys and
[`es.ts`](../src/i18n/es.ts) as an example. A partial translation is welcome.

1. Pick a stable language tag such as `fr` or `pt-BR`. Create a file in
   `src/i18n/`, for example `fr.ts`:

   ```ts
   import type { DeepPartial, Messages } from './types';

   export const fr: DeepPartial<Messages> = {
     settings: {
       title: 'Réglages',
       language: 'Langue',
       account: { signedInAs: 'Connexion en tant que {name}' },
     },
   };
   ```

2. In [`registry.ts`](../src/i18n/registry.ts), import the dictionary at the
   top (`import { fr } from './fr';`) and add this entry to `LOCALES`:

   ```ts
   fr: { label: 'Français', messages: fr },
   ```

   Use the language's own name for `label`. The registry key is the saved
   ID. This one entry updates the `Locale` type, startup lookup, message
   lookup and language selector.

3. Keep placeholders such as `{name}` and `{count}` intact. Omit untranslated
   keys instead of supplying empty strings. Missing messages fall back to
   English, including individual plural forms (`one` for a count of 1,
   `other` otherwise). UI messages do not change player data or translate
   the separate game content library.

4. Run `npm run typecheck` and `npm test -- --runInBand src/i18n`. Check the
   selector in both themes and at a narrow width, then reopen the app to
   verify the saved language. Include the dictionary and registry entry in
   the same review and mention any intentionally untranslated sections.
