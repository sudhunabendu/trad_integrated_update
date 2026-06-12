import { query } from '../config/db.js';
import { id } from '../utils/ids.js';
import { hmac, makeApiKey } from '../utils/crypto.js';
import { badRequest } from '../utils/errors.js';
export async function issueTenantKey({ tenant_id, name='Default key', scopes=['screening:read','screening:write'], prefix }) {
  const { rows } = await query('SELECT is_test_tenant FROM tenants WHERE tenant_id=$1', [tenant_id]);
  const isTest = rows[0]?.is_test_tenant;
  const actualPrefix = prefix || (isTest ? 'tl_test_' : 'tl_live_');
  if (isTest && actualPrefix === 'tl_live_') throw badRequest('TEST_TENANT_KEY_MISMATCH', 'Cannot issue a tl_live_ key for is_test_tenant=true');
  const api_key = makeApiKey(actualPrefix);
  const api_key_id = id('key');
  await query('INSERT INTO api_keys(api_key_id, tenant_id, name, key_prefix, key_hash, scopes, created_at) VALUES($1,$2,$3,$4,$5,$6,now())', [api_key_id, tenant_id, name, actualPrefix, hmac(api_key), JSON.stringify(scopes)]);
  return { api_key_id, api_key, scopes, _note:'Save this key - it will not be returned again' };
}
export async function revokeKey(tenantId, keyId) { await query('UPDATE api_keys SET revoked_at=now() WHERE tenant_id=$1 AND api_key_id=$2', [tenantId, keyId]); }
