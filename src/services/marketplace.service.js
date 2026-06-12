import { tx, query } from '../config/db.js';
import { id } from '../utils/ids.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import { issueTenantKey } from './api-key.service.js';
async function currentOverage() { const { rows } = await query("SELECT unit_price_cents FROM billing_tiers WHERE rate_type='MKT_OVERAGE' AND effective_to IS NULL ORDER BY effective_from DESC LIMIT 1"); return rows[0]?.unit_price_cents ?? 35; }
export async function createMarketplaceTenant(pathCode, body, auth) {
  if (auth.marketplace_code !== pathCode) throw forbidden('MARKETPLACE_MISMATCH', 'Marketplace key does not match path marketplace_code');
  const mkt = (await query("SELECT * FROM marketplaces WHERE marketplace_code=$1 AND status='active'", [pathCode])).rows[0]; if (!mkt) throw notFound('UNKNOWN_MARKETPLACE');
  const sku = (await query("SELECT * FROM marketplace_skus WHERE sku_code=$1 AND status='active'", [body.sku_code])).rows[0]; if (!sku) throw badRequest('INVALID_SKU', 'sku_code not in marketplace_skus table or deprecated');
  if (body.is_test_tenant && body.sku_code === 'MKT_ENTERPRISE') throw badRequest('INVALID_TEST_SKU', 'is_test_tenant=true requires MKT_FOUNDATION or MKT_FOUNDATION_AI');
  const overage = await currentOverage();
  if (!body.is_test_tenant && Number(body.mkt_overage_unit_price_cents) !== Number(overage)) throw badRequest('OVERAGE_RATE_MISMATCH', 'mkt_overage_unit_price_cents differs from platform policy');
  const tenant_id = id('ten');
  try {
    const tenant = await tx(async client => {
      const starts = body.mkt_validity_starts_at || new Date().toISOString();
      await client.query(`INSERT INTO tenants(tenant_id,name,slug,status,tenant_type,tenant_home,list_tier_code,ai_features_enabled,is_test_tenant,external_reference_id,created_at,mkt_package_name,mkt_included_transactions,mkt_overage_unit_price_cents,mkt_validity_starts_at,mkt_validity_ends_at) VALUES($1,$2,$3,'active','Market_place_app',$4,$5,$6,$7,$8,now(),$9,$10,$11,$12,($12::timestamp + interval '1 year'))`, [tenant_id, body.tenant_name, `${pathCode.toLowerCase()}-${body.external_reference_id.toLowerCase()}`, pathCode, sku.list_tier_code, sku.ai_features_enabled, body.is_test_tenant, body.external_reference_id, sku.sku_name, body.is_test_tenant ? null : sku.mkt_included_transactions, body.is_test_tenant ? null : overage, starts]);
      await client.query(`INSERT INTO tenant_contacts(tenant_contact_id,tenant_id,legal_name,address_line_1,address_line_2,city,country,zip_code,locale,timezone,primary_contact_name,primary_contact_email,primary_contact_phone,secondary_contact_name,secondary_contact_email,secondary_contact_phone,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,now(),now())`, [id('tc'), tenant_id, body.contact.legal_name, body.contact.address_line_1, body.contact.address_line_2, body.contact.city, body.contact.country, body.contact.zip_code, body.contact.locale, body.contact.timezone, body.contact.primary_contact_name, body.contact.primary_contact_email, body.contact.primary_contact_phone, body.contact.secondary_contact_name, body.contact.secondary_contact_email, body.contact.secondary_contact_phone]);
      await client.query(`INSERT INTO audit_events(event_id,event_type,actor_type,actor_id,tenant_id,entity_type,entity_id,metadata,created_at) VALUES($1,'tenant.created','api_key',$2,$3,'tenant',$3,$4,now())`, [id('evt'), auth.marketplace_key_id, tenant_id, JSON.stringify({ marketplace_code:pathCode, sku_code:body.sku_code })]);
      return (await client.query('SELECT * FROM tenants WHERE tenant_id=$1', [tenant_id])).rows[0];
    });
    return { ...tenant, sku_code: body.sku_code, api_keys:[await issueTenantKey({ tenant_id })] };
  } catch (e) { if (e.code === '23505') throw conflict('Duplicate external_reference_id within marketplace'); throw e; }
}
export async function lookupMarketplaceTenant(pathCode, extRef, auth) { if (auth.marketplace_code !== pathCode) throw forbidden('MARKETPLACE_MISMATCH', 'Marketplace key does not match path marketplace_code'); const { rows } = await query('SELECT * FROM tenants WHERE tenant_home=$1 AND external_reference_id=$2', [pathCode, extRef]); if (!rows[0]) throw notFound(); return rows[0]; }
export async function archiveMarketplaceTenant(pathCode, extRef, auth) { const t = await lookupMarketplaceTenant(pathCode, extRef, auth); await query("UPDATE tenants SET status='archived' WHERE tenant_id=$1", [t.tenant_id]); await query('UPDATE api_keys SET revoked_at=now() WHERE tenant_id=$1', [t.tenant_id]); return { status:'archived' }; }
