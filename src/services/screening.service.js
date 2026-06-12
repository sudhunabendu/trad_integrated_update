import { query } from '../config/db.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { getRiskConfig, riskLevel } from './risk-config.service.js';
import { classifyProduct } from './classifier.service.js';
import { resolvePublisherCodes, productCategoryApplies } from './jurisdiction.service.js';
import { scoreEntry } from './scoring.service.js';
import { env } from '../config/env.js';
import { redis } from '../config/redis.js';

const AI_DISCLAIMER = `This screening result was produced with AI assistance. The AI-generated classification and explanation are provided to support - not replace - human compliance judgment. Users must independently verify all regulatory matches, consult applicable regulations, and validate results before taking compliance action. TradeLenz accepts no liability for decisions made solely on the basis of AI-generated content.`;

async function tenant(tenantId) {
  const { rows } = await query('SELECT * FROM tenants WHERE tenant_id=$1 AND status=$2', [tenantId, 'active']);
  if (!rows[0]) throw notFound('Tenant not found');
  return rows[0];
}
async function enforceTestCap(t) {
  if (!t.is_test_tenant) return;
  const { rows } = await query(`SELECT count(*)::int AS c FROM api_call_logs WHERE tenant_id=$1 AND endpoint LIKE '%/screening/%' AND http_status < 400`, [t.tenant_id]);
  if (rows[0].c >= 100) throw forbidden('TEST_TENANT_LIMIT_REACHED', 'Test tenant has exceeded its 100-transaction lifetime cap. Contact a system administrator.');
}
async function activeEntries(tier, type) {
  const { rows } = await query(`
    SELECT e.*, l.code list_code, l.name list_name, l.effective_from, l.effective_to, l.package_tier, a.agency_id, a.code agency_code, a.publisher_type, a.publisher_code, a.regulated_product_categories, a.excluded_product_categories
    FROM list_entries e JOIN lists l ON l.list_id=e.list_id JOIN agencies a ON a.agency_id=l.agency_id
    WHERE l.is_active=true AND e.type=$1 AND (l.package_tier='FOUNDATION' OR $2='ENTERPRISE')`, [type, tier]);
  return rows;
}
function aggregate(matches, config) {
  const top = matches.length ? Math.max(...matches.map(m => m.match_score)) : 0;
  return { score: Number(top.toFixed(4)), ...riskLevel(top, config.risk_thresholds) };
}
export async function screenParty(tenantId, input) {
  const t = await tenant(tenantId); await enforceTestCap(t);
  const config = await getRiskConfig(tenantId);
  const entries = await activeEntries(t.list_tier_code, 'party');
  const matches = [];
  for (const row of entries) {
    const entry = row;
    const list = { code: row.list_code, name: row.list_name, effective_from: row.effective_from, effective_to: row.effective_to };
    const agency = { code: row.agency_code };
    const scored = scoreEntry({ subject: input, entry, list, agency, config });
    if (scored.match_score >= config.match_threshold) matches.push(scored);
  }
  matches.sort((a,b)=>b.match_score-a.match_score);
  const agg = aggregate(matches, config);
  return { node_type:'party', source_id: input.party_id || null, party_reference_id: input.party_reference_id || null, screening_result: agg.decision, overall_risk_score: agg.score, overall_risk_level: agg.risk_level, match_count: matches.length, matches: matches.slice(0,10), future_effective_matches_present: matches.some(m => m.regulatory_reference.effective_from && new Date(m.regulatory_reference.effective_from) > new Date()), ...(matches.some(m => m.regulatory_reference.effective_from && new Date(m.regulatory_reference.effective_from) > new Date()) ? { future_effective_note:'One or more matches are subject to regulations with a future effective_from date. Evaluate proximity against expected shipment/import dates to interpret risk.' } : {}) };
}
export async function screenProduct(tenantId, input) {
  const t = await tenant(tenantId); await enforceTestCap(t);
  const config = await getRiskConfig(tenantId);
  const productCategories = classifyProduct(input);
  if (!input.country_of_import) {
    return { node_type:'product', transaction_line_id: input.transaction_line_id || null, screening_result:'clear', overall_risk_score:0, overall_risk_level:'clear', match_count:0, product_categories_detected:productCategories, jurisdiction_skips_count:0, jurisdiction_skips:[], country_of_import:null, country_of_import_missing:true, country_of_import_note:'Country of import was not provided to determine the risk more effectively.', country_of_origin_missing:!input.country_of_origin, country_of_origin_warning: input.country_of_origin ? null : 'Country of origin was not provided. Supply it explicitly; supplier country is not a substitute.', matches:[] };
  }
  const pub = await resolvePublisherCodes(input.country_of_import);
  if (!pub.valid) throw badRequest('VALIDATION_ERROR', 'Invalid country_of_import');
  const entries = await activeEntries(t.list_tier_code, 'product');
  const matches=[], jurisdiction_skips=[];
  for (const row of entries) {
    const agency = { code: row.agency_code, publisher_code: row.publisher_code, regulated_product_categories: row.regulated_product_categories, excluded_product_categories: row.excluded_product_categories };
    if (!productCategoryApplies(agency, productCategories)) { jurisdiction_skips.push({ list_entry_id: row.list_entry_id, gate:'product_category', reason:'Product categories do not intersect agency regulated categories' }); continue; }
    if (!pub.publisher_codes.includes(row.publisher_code)) { jurisdiction_skips.push({ list_entry_id: row.list_entry_id, gate:'import_destination', reason:'Agency publisher does not apply to country_of_import' }); continue; }
    const list = { code: row.list_code, name: row.list_name, effective_from: row.effective_from, effective_to: row.effective_to };
    const scored = scoreEntry({ subject: { name: input.description || input.htn, description: input.description, address:{country: input.country_of_origin} }, entry: row, list, agency, config, productCategories });
    if (scored.match_score >= config.match_threshold) matches.push(scored);
  }
  matches.sort((a,b)=>b.match_score-a.match_score);
  const agg = aggregate(matches, config);
  const future = matches.some(m => m.regulatory_reference.effective_from && new Date(m.regulatory_reference.effective_from) > new Date());
  return { node_type:'product', transaction_line_id: input.transaction_line_id || null, screening_result: agg.decision, overall_risk_score: agg.score, overall_risk_level: agg.risk_level, match_count: matches.length, product_categories_detected: productCategories, jurisdiction_skips_count: jurisdiction_skips.length, jurisdiction_skips, country_of_import: input.country_of_import, country_of_import_missing:false, country_of_import_note:null, country_of_origin_missing:!input.country_of_origin, country_of_origin_warning: input.country_of_origin ? null : 'Country of origin was not provided. Supply it explicitly; supplier country is not a substitute.', matches: matches.slice(0,10), future_effective_matches_present:future, ...(future ? { future_effective_note:'One or more matches are subject to regulations with a future effective_from date. Evaluate proximity against expected shipment/import dates to interpret risk.' } : {}) };
}
export async function screenTransaction(tenantId, payload) {
  const t = await tenant(tenantId); await enforceTestCap(t);
  if ((payload.parties?.length || 0) > env.MAX_PARTIES_PER_TX || (payload.products?.length || 0) > env.MAX_PRODUCTS_PER_TX) throw badRequest('PAYLOAD_TOO_LARGE', 'Transaction exceeds payload limits');
  const config = await getRiskConfig(tenantId);
  const party_results = [];
  for (const p of payload.parties || []) party_results.push(await screenParty(tenantId, p));
  const product_results = [];
  for (const p of payload.products || []) product_results.push(await screenProduct(tenantId, p));
  const all = [...party_results.flatMap(r=>r.matches), ...product_results.flatMap(r=>r.matches)];
  const worstScore = Math.max(0, ...party_results.map(r=>r.overall_risk_score), ...product_results.map(r=>r.overall_risk_score));
  const mapped = riskLevel(worstScore, config.risk_thresholds);
  const missing = product_results.filter(r=>r.country_of_import_missing).map(r=>r.transaction_line_id).filter(Boolean);
  const ai = t.ai_features_enabled && mapped.decision !== 'clear' ? { explanation:'Potential regulatory match found. Human compliance review is required before action.', recommended_action:'Review match evidence and verify applicable regulation.', confidence:'medium', latency_ms:0 } : null;
  return { engine_version:'1.0', subject_type:'transaction', tenant_id:tenantId, risk_config_source:config.risk_config_source, risk_config_id:config.risk_config_id, overall_decision:mapped.decision, overall_risk_score:Number(worstScore.toFixed(4)), overall_risk_level:mapped.risk_level, total_match_count:all.length, country_of_import_note: missing.length ? `Country of import missing on lines: ${missing.join(', ')}` : null, party_results, product_results, all_matches: all, matched_lists:[...new Set(all.map(m=>m.list_name))], details: all[0] ? { reason:'Top regulatory match found', agency: all[0].agency_code } : null, ai_enrichment: ai, ai_disclaimer: ai ? AI_DISCLAIMER : null, response_time_ms:0 };
}
export async function idempotent(tenantId, requestId, fn) {
  if (!requestId) return fn();
  const key = `idem:${tenantId}:${requestId}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const result = await fn();
  await redis.set(key, JSON.stringify(result), 'EX', 86400);
  return result;
}
