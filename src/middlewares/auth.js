import { query } from '../config/db.js';
import { hmac, timingSafeEqualHex } from '../utils/crypto.js';
import { unauthorized, forbidden } from '../utils/errors.js';

async function findTenantKey(rawKey) {
  const prefix = rawKey.split('_').slice(0, 2).join('_') + '_';
  const hash = hmac(rawKey);
  const { rows } = await query(`
    SELECT k.*, t.status AS tenant_status, t.is_test_tenant, t.tenant_type, t.list_tier_code, t.ai_features_enabled
    FROM api_keys k JOIN tenants t ON t.tenant_id = k.tenant_id
    WHERE k.key_prefix = $1 AND k.revoked_at IS NULL AND (k.expires_at IS NULL OR k.expires_at > now())
  `, [prefix]);
  return rows.find(r => timingSafeEqualHex(r.key_hash, hash));
}

async function findMarketplaceKey(rawKey) {
  const parts = rawKey.split('_');
  const prefix = parts.slice(0, 3).join('_') + '_';
  const hash = hmac(rawKey);
  const { rows } = await query(`SELECT * FROM marketplace_api_keys WHERE key_prefix=$1 AND status='active' AND revoked_at IS NULL`, [prefix]);
  return rows.find(r => timingSafeEqualHex(r.key_hash, hash));
}

export async function requireApiKey(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const [scheme, rawKey] = auth.split(' ');
    if (scheme !== 'ApiKey' || !rawKey) throw unauthorized();
    const key = await findTenantKey(rawKey);
    if (!key || key.tenant_status !== 'active') throw unauthorized();
    req.auth = { type: 'api_key', tenant_id: key.tenant_id, api_key_id: key.api_key_id, scopes: key.scopes || [], key };
    next();
  } catch (err) { next(err); }
}

export async function requireMarketplaceKey(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const [scheme, rawKey] = auth.split(' ');
    if (scheme !== 'MarketplaceKey' || !rawKey) throw unauthorized('Missing or invalid marketplace key');
    const key = await findMarketplaceKey(rawKey);
    if (!key) throw unauthorized('Missing or invalid marketplace key');
    req.auth = { type: 'marketplace_key', marketplace_code: key.marketplace_code, marketplace_key_id: key.marketplace_key_id, scopes: ['marketplace:tenant:create'] };
    next();
  } catch (err) { next(err); }
}

export const requireScope = (scope) => (req, res, next) => {
  if (!req.auth?.scopes?.includes(scope) && !req.auth?.scopes?.includes('admin')) return next(forbidden('FORBIDDEN', 'API key lacks required scope'));
  next();
};

export const requireTenantAccess = (param = 'id') => (req, res, next) => {
  if (req.auth?.scopes?.includes('admin')) return next();
  if (req.auth?.tenant_id !== req.params[param]) return next(forbidden('FORBIDDEN', 'Cross-tenant access is not allowed'));
  next();
};
