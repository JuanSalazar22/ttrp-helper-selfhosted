# Community rules and languages

## First release

Keep the app usable offline with no account. Players can import JSON rulesets.
Maintainers can ship reviewed modules for mechanics that need custom code.
Both routes use the same character library, local saves, export and optional
self-hosted sync. No remote plugin service or third-party storage is required.

### Rules and character compatibility

- Centralize system metadata, character factories, summaries, migration and
  sheet selection. Preserve the existing D&D and WFRP IDs, saved character
  formats, custom sheets and Hammergen import.
- Add a generic sheet for versioned packs with a stable ID, name, translated
  labels, text and integer fields, bounded counters and optional dice rolls.
  Use the existing dice engine. Validate sizes, identifiers, defaults, numeric
  limits and dice counts; reject duplicates and unsupported formats. Packs
  contain data only. Never execute expressions as code.
- Store the installed catalog locally. Embed a copy of the validated definition
  in each new custom character so a shared file or synced sheet opens offline
  even without the pack installed. Replacing a pack affects new sheets only.
  The trade-off is extra bytes per sheet; bound the pack size. Never install
  definitions globally from a character or overwrite unsupported characters.
- Ship an original bilingual example and contributor instructions. Distinguish
  the AGPL code from publisher content. Do not assume permission to redistribute
  the existing WFRP library extends to other projects or commercial hosts.

### Language and UI

Use one locale registry for settings, startup, persistence and lookup. Keep
English fallback for missing messages and existing Spanish coverage. Contributors
add partial UI dictionaries through review; players can translate fields inside
their own packs without editing the application.

Make the character library the entry point. Prioritize a labeled create action,
group import formats by purpose, and show actionable empty, error and search
states. Keep the layout usable on small screens and wide browsers, in both
themes, with large touch targets and accessible labels. Preserve existing sheets.

### Verification

Test valid and invalid packs, character export/import and cloud round trips,
independence from the installed catalog, locale fallback and the two built-ins.
Run the existing test suite, type check and web build. Check creation, edits,
reopening and imports on a narrow and wide layout where available.

## Independent hosting milestones

1. Private backups: add an opt-in scheduled, encrypted snapshot to host-owned
   storage with retention and a restore drill into an empty directory. Cover
   server accounts, synced characters and portraits. Keep the key separate.
   A failed backup must be visible and must not rotate out good copies.
   Explain that unsynced device-only characters require a separate export.
2. Scale: retain the current file-based default. Start with an opt-in indexed
   character store for a single server and an explicit migration with rollback.
   Test isolation by user, concurrent updates, tombstones, portraits and restore.
   Measure reads and writes on synthetic data before claiming higher capacity.
   Multiple API replicas require shared account, challenge and portrait state
   too; do not advertise them as supported by a character-store change alone.
