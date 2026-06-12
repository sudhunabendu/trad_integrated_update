import { query } from '../config/db.js';
import { badRequest } from '../utils/errors.js';
import { addMonthsToYearMonth, formatYearMonth, validateYearMonth } from './usage.service.js';

const CSV_COLUMNS = [
  'report_year_month',
  'tenant_id',
  'tenant_name',
  'tenant_status',
  'tenant_type',
  'tenant_home',
  'list_tier_code',
  'is_test_tenant',
  'metric_screenings',
  'billable_screenings',
  'included_transactions',
  'annual_usage_to_date',
  'overage_transactions',
  'unit_price_cents',
  'amount_cents',
  'currency',
  'pricing_status',
];

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function rowsToCsv(rows) {
  const lines = [CSV_COLUMNS.join(',')];

  for (const row of rows) {
    lines.push(CSV_COLUMNS.map(column => csvEscape(row[column])).join(','));
  }

  return `${lines.join('\n')}\n`;
}

function getYearMonthFromTimestamp(timestamp, fallbackYearMonth) {
  if (!timestamp) return fallbackYearMonth;
  return formatYearMonth(new Date(timestamp));
}

async function getTenantScreeningsForMonth(yearMonth) {
  const { rows } = await query(
    `SELECT tenant_id, value
       FROM usage_aggregates_monthly
      WHERE year_month = $1
        AND metric_code = 'SCREENINGS'`,
    [yearMonth]
  );

  return new Map(rows.map(row => [row.tenant_id, Number(row.value || 0)]));
}

async function getTenantScreeningSum(tenantId, fromYearMonth, toYearMonth) {
  if (fromYearMonth > toYearMonth) return 0;

  const { rows } = await query(
    `SELECT COALESCE(SUM(value), 0)::bigint AS value
       FROM usage_aggregates_monthly
      WHERE tenant_id = $1
        AND metric_code = 'SCREENINGS'
        AND year_month >= $2
        AND year_month <= $3`,
    [tenantId, fromYearMonth, toYearMonth]
  );

  return Number(rows[0]?.value || 0);
}

async function getApiCallerTiers(tenant, reportYearMonth) {
  const specific = await query(
    `SELECT *
       FROM billing_tiers
      WHERE tenant_id = $1
        AND rate_type = 'API_CALLER_TIER'
        AND package_code = $2
        AND effective_from <= ((($3 || '-01')::date + INTERVAL '1 month') - INTERVAL '1 day')::date
        AND (effective_to IS NULL OR effective_to >= ($3 || '-01')::date)
      ORDER BY lower_bound ASC`,
    [tenant.tenant_id, tenant.list_tier_code, reportYearMonth]
  );

  if (specific.rows.length > 0) return specific.rows;

  const global = await query(
    `SELECT *
       FROM billing_tiers
      WHERE tenant_id IS NULL
        AND rate_type = 'API_CALLER_TIER'
        AND package_code = $1
        AND effective_from <= ((($2 || '-01')::date + INTERVAL '1 month') - INTERVAL '1 day')::date
        AND (effective_to IS NULL OR effective_to >= ($2 || '-01')::date)
      ORDER BY lower_bound ASC`,
    [tenant.list_tier_code, reportYearMonth]
  );

  return global.rows;
}

function computeGraduatedBilling(screenings, tiers) {
  if (tiers.length === 0) {
    return {
      amount_cents: null,
      unit_price_cents: '',
      pricing_status: 'no_tier_configured',
    };
  }

  let total = 0;
  let hasTbdPrice = false;
  const tierPrices = [];

  for (const tier of tiers) {
    const lower = Math.max(Number(tier.lower_bound || 1), 1);
    const upper = tier.upper_bound === null || tier.upper_bound === undefined
      ? Number.POSITIVE_INFINITY
      : Number(tier.upper_bound);
    const unitsInBand = Math.max(0, Math.min(screenings, upper) - lower + 1);

    tierPrices.push(`${tier.tier_code || 'tier'}:${tier.unit_price_cents ?? 'TBD'}`);

    if (unitsInBand <= 0) continue;
    if (tier.unit_price_cents === null || tier.unit_price_cents === undefined) {
      hasTbdPrice = true;
      continue;
    }

    total += unitsInBand * Number(tier.unit_price_cents);
  }

  return {
    amount_cents: hasTbdPrice ? null : total,
    unit_price_cents: tierPrices.join('|'),
    pricing_status: hasTbdPrice ? 'tier_prices_tbd' : 'computed',
  };
}

async function buildApiCallerBillingRow(tenant, reportYearMonth, monthlyScreenings) {
  if (tenant.is_test_tenant) {
    return {
      report_year_month: reportYearMonth,
      tenant_id: tenant.tenant_id,
      tenant_name: tenant.name,
      tenant_status: tenant.status,
      tenant_type: tenant.tenant_type,
      tenant_home: tenant.tenant_home,
      list_tier_code: tenant.list_tier_code,
      is_test_tenant: tenant.is_test_tenant,
      metric_screenings: monthlyScreenings,
      billable_screenings: 0,
      included_transactions: '',
      annual_usage_to_date: '',
      overage_transactions: '',
      unit_price_cents: '',
      amount_cents: '',
      currency: 'USD',
      pricing_status: 'excluded_test_tenant',
    };
  }

  const tiers = await getApiCallerTiers(tenant, reportYearMonth);
  const billing = computeGraduatedBilling(monthlyScreenings, tiers);

  return {
    report_year_month: reportYearMonth,
    tenant_id: tenant.tenant_id,
    tenant_name: tenant.name,
    tenant_status: tenant.status,
    tenant_type: tenant.tenant_type,
    tenant_home: tenant.tenant_home,
    list_tier_code: tenant.list_tier_code,
    is_test_tenant: tenant.is_test_tenant,
    metric_screenings: monthlyScreenings,
    billable_screenings: monthlyScreenings,
    included_transactions: '',
    annual_usage_to_date: '',
    overage_transactions: '',
    unit_price_cents: billing.unit_price_cents,
    amount_cents: billing.amount_cents,
    currency: tiers[0]?.currency || 'USD',
    pricing_status: billing.pricing_status,
  };
}

async function getActiveMarketplaceOverageRate(reportYearMonth) {
  const { rows } = await query(
    `SELECT unit_price_cents, currency
       FROM billing_tiers
      WHERE tenant_id IS NULL
        AND rate_type = 'MKT_OVERAGE'
        AND effective_from <= ((($1 || '-01')::date + INTERVAL '1 month') - INTERVAL '1 day')::date
        AND (effective_to IS NULL OR effective_to >= ($1 || '-01')::date)
      ORDER BY effective_from DESC
      LIMIT 1`,
    [reportYearMonth]
  );

  return rows[0] || { unit_price_cents: 35, currency: 'USD' };
}

async function buildMarketplaceBillingRow(tenant, reportYearMonth, monthlyScreenings) {
  const activeOverageRate = await getActiveMarketplaceOverageRate(reportYearMonth);
  const currency = activeOverageRate.currency || 'USD';

  if (tenant.is_test_tenant) {
    return {
      report_year_month: reportYearMonth,
      tenant_id: tenant.tenant_id,
      tenant_name: tenant.name,
      tenant_status: tenant.status,
      tenant_type: tenant.tenant_type,
      tenant_home: tenant.tenant_home,
      list_tier_code: tenant.list_tier_code,
      is_test_tenant: tenant.is_test_tenant,
      metric_screenings: monthlyScreenings,
      billable_screenings: 0,
      included_transactions: '',
      annual_usage_to_date: '',
      overage_transactions: '',
      unit_price_cents: '',
      amount_cents: '',
      currency,
      pricing_status: 'excluded_test_tenant',
    };
  }

  const included = Number(tenant.mkt_included_transactions || 0);
  const unitPrice = Number(tenant.mkt_overage_unit_price_cents ?? activeOverageRate.unit_price_cents ?? 35);
  const validityStartMonth = getYearMonthFromTimestamp(tenant.mkt_validity_starts_at, reportYearMonth);
  const previousMonth = addMonthsToYearMonth(reportYearMonth, -1);
  const usageBeforePeriod = await getTenantScreeningSum(tenant.tenant_id, validityStartMonth, previousMonth);
  const annualUsageToDate = usageBeforePeriod + monthlyScreenings;
  const previousOverage = Math.max(0, usageBeforePeriod - included);
  const totalOverageToDate = Math.max(0, annualUsageToDate - included);
  const periodOverage = Math.max(0, totalOverageToDate - previousOverage);

  return {
    report_year_month: reportYearMonth,
    tenant_id: tenant.tenant_id,
    tenant_name: tenant.name,
    tenant_status: tenant.status,
    tenant_type: tenant.tenant_type,
    tenant_home: tenant.tenant_home,
    list_tier_code: tenant.list_tier_code,
    is_test_tenant: tenant.is_test_tenant,
    metric_screenings: monthlyScreenings,
    billable_screenings: monthlyScreenings,
    included_transactions: included,
    annual_usage_to_date: annualUsageToDate,
    overage_transactions: periodOverage,
    unit_price_cents: unitPrice,
    amount_cents: periodOverage * unitPrice,
    currency,
    pricing_status: periodOverage > 0 ? 'overage_computed' : 'within_included_allotment',
  };
}

export async function buildBillingReportCsv(options = {}) {
  const reportYearMonth = validateYearMonth(options.year_month || formatYearMonth());

  const { rows: tenants } = await query(
    `SELECT tenant_id, name, status, tenant_type, tenant_home, list_tier_code,
            ai_features_enabled, is_test_tenant, mkt_included_transactions,
            mkt_overage_unit_price_cents, mkt_validity_starts_at, mkt_validity_ends_at
       FROM tenants
      ORDER BY tenant_type ASC, tenant_id ASC`
  );

  const monthlyScreenings = await getTenantScreeningsForMonth(reportYearMonth);
  const reportRows = [];

  for (const tenant of tenants) {
    const screenings = monthlyScreenings.get(tenant.tenant_id) || 0;

    if (tenant.tenant_type === 'API_Caller') {
      reportRows.push(await buildApiCallerBillingRow(tenant, reportYearMonth, screenings));
    } else if (tenant.tenant_type === 'Market_place_app') {
      reportRows.push(await buildMarketplaceBillingRow(tenant, reportYearMonth, screenings));
    } else {
      throw badRequest('VALIDATION_ERROR', `Unsupported tenant_type: ${tenant.tenant_type}`);
    }
  }

  return {
    year_month: reportYearMonth,
    filename: `tradelenz-billing-report-${reportYearMonth}.csv`,
    csv: rowsToCsv(reportRows),
  };
}
