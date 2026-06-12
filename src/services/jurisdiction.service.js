import { query } from '../config/db.js';

export async function resolvePublisherCodes(countryOfImport) {
  if (!countryOfImport) return { valid: false, publisher_codes: [] };
  const { rows } = await query('SELECT location_code, bloc_code FROM geo_locations WHERE location_code=$1 AND location_type=$2', [countryOfImport, 'country']);
  if (!rows[0]) return { valid: false, publisher_codes: [] };
  const codes = [rows[0].location_code];
  if (rows[0].bloc_code) codes.push(rows[0].bloc_code);
  return { valid: true, publisher_codes: codes };
}
export function productCategoryApplies(agency, categories) {
  const regulated = agency.regulated_product_categories || ['all'];
  const excluded = agency.excluded_product_categories || [];
  if (categories.some(c => excluded.includes(c))) return false;
  return regulated.includes('all') || categories.some(c => regulated.includes(c));
}
