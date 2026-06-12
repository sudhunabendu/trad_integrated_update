import { tx, query } from '../config/db.js';
import { id } from '../utils/ids.js';
import { conflict, forbidden, notFound } from '../utils/errors.js';
import { issueTenantKey } from './api-key.service.js';
export async function createAdminTenant(body, actor='system') {
  const tenant_id = id('ten');
  try {
    return await tx(async (client) => {
      await client.query(`INSERT INTO tenants(tenant_id,name,slug,status,tenant_type,tenant_home,list_tier_code,ai_features_enabled,is_test_tenant,created_at) VALUES($1,$2,$3,'active','API_Caller',$4,$5,true,$6,now())`, [tenant_id, body.name, body.slug, body.tenant_home, body.list_tier_code, body.is_test_tenant]);
      await insertContact(client, tenant_id, body.contact);
      await client.query(`INSERT INTO audit_events(event_id,event_type,actor_type,actor_id,tenant_id,entity_type,entity_id,metadata,created_at) VALUES($1,'tenant.created','admin_user',$2,$3,'tenant',$3,$4,now())`, [id('evt'), actor, tenant_id, JSON.stringify({ fields:['tenant','contact'] })]);
      const tenant = (await client.query('SELECT * FROM tenants WHERE tenant_id=$1', [tenant_id])).rows[0];
      return tenant;
    }).then(async tenant => ({ ...tenant, api_keys:[await issueTenantKey({ tenant_id })] }));
  } catch (e) { if (e.code === '23505') throw conflict('Duplicate tenant slug or key name'); throw e; }
}
async function insertContact(client, tenant_id, c) {
  await client.query(`INSERT INTO tenant_contacts(tenant_contact_id,tenant_id,legal_name,address_line_1,address_line_2,city,country,zip_code,locale,timezone,primary_contact_name,primary_contact_email,primary_contact_phone,secondary_contact_name,secondary_contact_email,secondary_contact_phone,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,now(),now())`, [id('tc'), tenant_id, c.legal_name,c.address_line_1,c.address_line_2,c.city,c.country,c.zip_code,c.locale,c.timezone,c.primary_contact_name,c.primary_contact_email,c.primary_contact_phone,c.secondary_contact_name,c.secondary_contact_email,c.secondary_contact_phone]);
}
export async function getTenant(tenantId) { const { rows } = await query('SELECT * FROM tenants WHERE tenant_id=$1', [tenantId]); if (!rows[0]) throw notFound(); return rows[0]; }
export async function updateApiCallerContact(tenantId, patch, actor='system') {
  const t = await getTenant(tenantId); if (t.tenant_type !== 'API_Caller') throw forbidden('FORBIDDEN', 'Marketplace contact data must be edited through marketplace endpoints');
  const keys = Object.keys(patch); const sets = keys.map((k,i)=>`${k}=$${i+2}`).join(', ');
  const { rows } = await query(`UPDATE tenant_contacts SET ${sets}, updated_at=now() WHERE tenant_id=$1 RETURNING *`, [tenantId, ...keys.map(k=>patch[k])]);
  await query(`INSERT INTO audit_events(event_id,event_type,actor_type,actor_id,tenant_id,entity_type,entity_id,metadata,created_at) VALUES($1,'tenant_contact.updated','admin_user',$2,$3,'tenant_contact',$3,$4,now())`, [id('evt'), actor, tenantId, JSON.stringify({ fields_changed: keys })]);
  return rows[0];
}
