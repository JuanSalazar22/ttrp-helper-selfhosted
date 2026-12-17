# Contributing to TTRP Helper

Choose the smallest extension that works for your game. Rules packs are data
you can install without a build. New app languages and code-based systems
ship through review. The app must remain playable offline without an account.

## Play a new system without writing code

1. Save [Wayfarers](examples/wayfarers.rules.json) as a JSON file. It's an
   original starter sheet: roll `2d6` plus Wits or Grit, and spend Supplies
   as the party travels. Change the fields and labels to suit your table.
2. In **Characters → Import → Ruleset**, choose the file, check its name and
   field count, then select **Install and create**. Enter a name and create
   your character. Try editing Supplies, rolling Wits and reopening the sheet.
3. To share the template, send the `.rules.json` file. To share a specific
   character, export its `.ttrp.json` file. **That file includes the full
   rules pack**, as does optional account sync. Do not include private GM
   notes or material you lack permission to share.

The installed catalog belongs to this device, not to a server account.
Reimporting the same pack ID replaces its template for **new** characters.
Removing it under Import leaves existing characters playable. Importing
a character does not install its template. Back up your template files
separately if you want to create new characters on another device.

### Pack format, version 1

Use a UTF-8 JSON object, at most 64 KiB. The complete set of top-level keys:

- `version`: `1`, the file format version, not the game's edition.
- `id`: a stable ID like `my-table-2e`. IDs start with a lowercase ASCII
  letter, followed by lowercase letters, digits, `_` or `-`, up to 48
  characters total. Object prototype names such as `constructor` are reserved.
- `name`: display name, up to 80 characters.
- `fields`: 1–64 entries in display order. The catalog holds up to 50 packs.

Each field needs a unique `id` with the same restrictions, a `label` of up
to 80 characters, a `type`, and an `initial` value. Optional `labels` maps
locale IDs to translated labels, e.g. `"labels": {"es": "Ingenio"}`.
The app falls back to `label`. Choose one of:

- `text`: a string up to 4,000 characters, including the empty string.
- `number`: integer `min`, `max` and `initial` between −99,999 and 99,999.
  The initial value must be within the specified range.
- `counter`: like `number`, with `min` set to 0 and a positive `max`.
  Displays a progress bar and quick adjustment buttons.

Numbers and counters accept optional `dice` in `NdS` form: 1–20 dice with
2–100 sides each. The current field value is the modifier: `2d6` with a value
of −1 rolls `2d6-1`. No extra properties, scripts or arbitrary formulas.
See [the parser](src/systems/packs.ts) and [tests](src/systems/__tests__/packs.test.ts).

## Add a language

See [Translating](docs/TRANSLATING.md) for partial UI dictionaries, fallback
behavior and translated field labels. You don't need a complete translation
to contribute.

## Contribute a code-based system

Use a reviewed module when a game needs custom calculations, dice mechanics
or layout. Imported packs never load code.

1. Define your character type, defaults and migration in `src/types/`.
   Give it a unique literal `system`, numeric `schemaVer`, `name` and `tags`.
   Keep data JSON-serializable. Add the type to `CharacterData` in
   [src/types/index.ts](src/types/index.ts). `GameSystem` follows automatically.
2. Register `id`, `label`, `sub`, `create(name)`, `read(raw)` and `summary(raw)`
   in [builtins](src/systems/registry.ts). Validate incoming data and migrate
   old versions in `read`; reject unsupported versions. Return short display
   strings in `summary`. Keep this path inexpensive: it runs for visible cards.
3. Build a sheet under `src/components/<system>/`. Accept `character`,
   `onChange`, `portraitUri` and `onPortraitChange`. Let the existing hook
   handle persistence and sync. Add a typed render branch in
   [CharacterSheetView](src/systems/CharacterSheetView.tsx). Use the theme
   and locale hooks for controls and copy.
4. Test defaults, invalid inputs, migrations, round trips and calculations.
   Check mobile and wide layouts in both themes, offline creation, reopening,
   character import and export. Include a small original fixture.

## Before submitting

Run `npm ci`, `npm run typecheck`, `npm test -- --runInBand` and
`npm run build:web`. For server changes run `npm ci --prefix api` and
`npm test --prefix api` on a current Node 22 release. Document any migration
and rollback. Use a focused conventional commit, describe player-visible
changes and list the checks you ran.

Code contributions are under [AGPL-3.0-or-later](LICENSE). Include provenance,
license and attribution for non-code contributions. The bundled WFRP library
has separate permissions; it is **not** a reusable open-content pack. See
[README](README.md#content--licensing) and [NOTICE](NOTICE.md). Never include
real account data, portraits, backups, secrets or private character exports
in a contribution.
