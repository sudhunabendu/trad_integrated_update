import { hmac } from '../src/utils/crypto.js';
const key = process.argv[2];
if (!key) { console.error('Usage: npm run key:hash -- <raw_api_key>'); process.exit(1); }
console.log(hmac(key));
