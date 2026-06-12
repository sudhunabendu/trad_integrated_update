import { query } from '../config/db.js';
import { badRequest } from '../utils/errors.js';
export const DEFAULT_WEIGHTS = { NAME_SIMILARITY:0.35, COUNTRY_RISK:0.20, ADDRESS_RISK:0.10, PRODUCT_SAFETY:0.15, HAZARD_TYPE:0.05, ENFORCEMENT_ACTIONS:0.10, HISTORICAL_ALERTS:0.03, EXTERNAL_REF:0.02 };
export const DEFAULT_THRESHOLDS = { blocked:0.80, high:0.60, medium:0.35, low:0.10 };
export const DEFAULT_HAZARDS = { RADIATION:0.95, BIOLOGICAL:0.92, LEAD:0.90, FIRE:0.85, CHEMICAL:0.85, ELECTRICAL:0.80, STRANGULATION:0.80, FLAMMABILITY:0.75, CHOKING:0.70 };
export const DEFAULT_AI = { enabled:true, product_classification:true, decision_explanation:true };
export function validateRiskConfigPatch(body) {
  if (body.dimension_weights) {
    const sum = Object.values(body.dimension_weights).reduce((a,b)=>a+Number(b),0);
    if (Math.abs(sum - 1) > 0.01) throw badRequest('WEIGHTS_SUM_INVALID', 'dimension_weights must sum to 1.00 +/- 0.01');
  }
  if (body.risk_thresholds) {
    const t = body.risk_thresholds;
    if (!(t.blocked > t.high && t.high > t.medium && t.medium > t.low)) throw badRequest('THRESHOLDS_INVALID', 'risk thresholds must satisfy blocked > high > medium > low');
  }
  if (body.ai_features && Object.values(body.ai_features).some(v => typeof v !== 'boolean')) throw badRequest('AI_FEATURES_INVALID', 'ai_features values must be booleans');
}
export async function getRiskConfig(tenantId) {
  const { rows } = await query('SELECT * FROM tenant_risk_configs WHERE tenant_id=$1', [tenantId]);
  const r = rows[0];
  return { risk_config_source: r ? 'tenant_config' : 'platform_defaults', risk_config_id: r?.config_id || null, match_threshold: Number(r?.match_threshold ?? 0.65), min_name_score: Number(r?.min_name_score ?? 0.72), risk_thresholds: r?.risk_thresholds || DEFAULT_THRESHOLDS, dimension_weights: r?.dimension_weights || DEFAULT_WEIGHTS, hazard_severity: r?.hazard_severity || DEFAULT_HAZARDS, ai_features: r?.ai_features || DEFAULT_AI };
}
export function riskLevel(score, thresholds = DEFAULT_THRESHOLDS) {
  if (score >= thresholds.blocked) return { risk_level:'blocked', decision:'blocked' };
  if (score >= thresholds.high) return { risk_level:'high', decision:'requires_review' };
  if (score >= thresholds.medium) return { risk_level:'medium', decision:'requires_review' };
  if (score >= thresholds.low) return { risk_level:'low', decision:'clear' };
  return { risk_level:'clear', decision:'clear' };
}
