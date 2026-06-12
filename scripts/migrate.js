import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../src/config/db.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reset = process.argv.includes('--reset');
if (reset) {
  await query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`);
}
const dir = path.join(__dirname, '..', 'db', 'migrations');
for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()) {
  await query(fs.readFileSync(path.join(dir,file),'utf8'));
  await query('INSERT INTO schema_migrations(filename) VALUES($1) ON CONFLICT DO NOTHING',[file]);
  console.log(`applied ${file}`);
}
process.exit(0);
