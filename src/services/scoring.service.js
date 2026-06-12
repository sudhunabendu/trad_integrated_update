import { similarity, normalizeName } from '../utils/strings.js';
import { riskLevel } from './risk-config.service.js';

export function scoreEntry({ subject, entry, list, agency, config, productCategories = [] }) {
  const nameScore = similarity(subject.name || subject.description || '', entry.name || '');
  const countryScore = subject.address?.country && entry.country === subject.address.country ? 1 : 0.5;
  const addressScore = subject.address?.city && entry.city && normalizeName(subject.address.city) === normalizeName(entry.city) ? 1 : 0;
  const productScore = productCategories.includes(entry.product_category) ? 1 : (entry.product_category ? 0.2 : 0);
  const hazards = entry.raw_data_json?.hazards || [];
  const hazardScore = hazards.reduce((m,h)=>Math.max(m, config.hazard_severity[h.type] || 0), 0);
  const externalScore = subject.external_reference_id && entry.external_reference_id === subject.external_reference_id ? 1 : 0;
  const dim = {
    NAME_SIMILARITY: nameScore,
    COUNTRY_RISK: countryScore,
    ADDRESS_RISK: addressScore,
    PRODUCT_SAFETY: productScore,
    HAZARD_TYPE: hazardScore,
    ENFORCEMENT_ACTIONS: 0.6,
    HISTORICAL_ALERTS: 0,
    EXTERNAL_REF: externalScore
  };
  const score = Object.entries(config.dimension_weights).reduce((acc,[k,w]) => acc + (dim[k] || 0) * Number(w), 0);
  const mapped = riskLevel(score, config.risk_thresholds);
  return {
    match_id: `mt_${entry.list_entry_id}`,
    list_entry_id: entry.list_entry_id,
    agency_code: agency.code,
    list_code: list.code,
    list_name: list.name,
    match_score: Number(score.toFixed(4)),
    risk_level: mapped.risk_level,
    decision: mapped.decision,
    dimension_scores: Object.entries(dim).map(([dimension, raw_score]) => ({ dimension, raw_score: Number(raw_score.toFixed(4)), weight: config.dimension_weights[dimension] || 0, contribution: Number(((config.dimension_weights[dimension] || 0) * raw_score).toFixed(4)) })),
    regulatory_reference: { agency: agency.code, regulation_id: list.code, enforcement_type: entry.raw_data_json?.enforcement_type || 'IMPORT_ALERT', date: list.effective_from, effective_from: list.effective_from, effective_to: list.effective_to },
    hazards,
    jurisdiction_applies: true,
    product_categories: productCategories
  };
}
