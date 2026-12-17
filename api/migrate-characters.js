import path from 'node:path';
import { exportJSON, migrateToSQLite } from './character-store.js';

const dir = process.env.DATA_DIR || '/data';
const [command, option, ...extra] = process.argv.slice(2);

if (command === 'to-sqlite' && !extra.length && (option === undefined || option === '--allow-empty')) {
  const count = migrateToSQLite(dir, { allowEmpty: option === '--allow-empty' });
  console.log(`Migrated ${count} character rows to characters.sqlite. Start with CHARACTER_STORE=sqlite.`);
} else if (command === 'export-json' && !option && !extra.length) {
  const destination = path.join(dir, 'character-export');
  const count = exportJSON(dir, destination);
  console.log(`Exported ${count} character rows to ${destination}. The active store has not changed.`);
} else {
  console.error('Usage: node migrate-characters.js to-sqlite [--allow-empty] | export-json');
  process.exitCode = 1;
}
