import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../src/config/db.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, '..', 'db', 'seeds');
for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()) {
  await query(fs.readFileSync(path.join(dir,file),'utf8'));
  console.log(`seeded ${file}`);
}
console.log('Dev API keys: tl_live_acme_001, tl_live_contoso_001, tl_test_sandbox_001, tl_admin_platform_001, mk_live_ariba_partner_001');
process.exit(0);
