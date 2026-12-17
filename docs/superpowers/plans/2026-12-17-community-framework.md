# Community framework implementation plan

> **For agentic workers:** Use subagent-driven-development for independent tasks. Steps use checkbox syntax for tracking.

**Goal:** Make a new system playable from an imported JSON file and prepare the self-hosted service for growth.

**Architecture:** Keep the specialized sheets. A registry handles the shared lifecycle and a generic renderer consumes validated field definitions embedded in characters. Host options remain independent of offline play.

**Tech stack:** Expo, React Native, TypeScript, SQLite, Jest, Node, Docker Compose.

---

### Packs and sheets
- [x] In `src/systems/__tests__/packs.test.ts`, round-trip a character through `cloudRowToLocalParams`, check legacy factories and reject invalid IDs, rolls and bounds. Run `npm test -- --runInBand packs.test` before and after adding `src/systems/packs.ts` and `src/systems/registry.ts`.
- [x] Extend `src/types/index.ts` with the custom character variant. Use the registry in `src/hooks/useCharacter.ts`, `src/hooks/useCharacterList.ts`, `src/lib/transfer.ts` and `app/character/[id].tsx`. Reject unknown systems without rewriting them.
- [x] Wire `src/components/ui/CreateCharacterModal.tsx` to the catalog. Render editable fields and rolls in `src/components/custom/CustomSheet.tsx`. Document the tested example in `CONTRIBUTING.md`.

### Language and library
- [x] Derive locales from `src/i18n/registry.ts`, test fallback and persisted choices, and source `app/_layout.tsx` and `app/(tabs)/settings.tsx` from the same registry.
- [x] Update `app/(tabs)/index.tsx` with separate character, Hammergen and ruleset imports, responsive library actions, localized summaries, search and feedback. Update `src/i18n/en.ts` and `src/i18n/es.ts` together.

### Hosting
- [x] Test synthetic isolated restores and failures before adding the encrypted backup workflow under `deploy/`. Document scheduling, retention and key management in `docs/BACKUPS.md`.
- [x] Test both storage modes with synthetic user data, then extract the store from `api/server.js`. Expose optional indexed storage in `docker-compose.yml` and document migration, rollback and measurement in `docs/SCALING.md`.
- [x] Run `npm test -- --runInBand`, `npm run typecheck`, `npm run build:web`, hosting tests and `git diff --check`. Record unavailable checks and deployment limits.

Compose configuration validated, but the local daemon was unavailable for a live stack test. Backup tests exercise real encryption with simulated Compose state. Storage benchmarks cover a single host, not a multi-replica deployment.
