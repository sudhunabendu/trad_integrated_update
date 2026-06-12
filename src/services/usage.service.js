import { query } from '../config/db.js';
import { badRequest } from '../utils/errors.js';

const YEAR_MONTH_RE = /^\d{4}-\d{2}$/;

export function formatYearMonth(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function validateYearMonth(yearMonth) {
  if (!YEAR_MONTH_RE.test(yearMonth)) {
    throw badRequest('VALIDATION_ERROR', 'year_month must use YYYY-MM format');
  }

  const [, month] = yearMonth.split('-').map(Number);
  if (month < 1 || month > 12) {
    throw badRequest('VALIDATION_ERROR', 'year_month month must be between 01 and 12');
  }

  return yearMonth;
}

export function addMonthsToYearMonth(yearMonth, offset) {
  validateYearMonth(yearMonth);
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return formatYearMonth(date);
}

export async function getTenantUsageHistory(tenantId, options = {}) {
  const toYearMonth = validateYearMonth(options.to_year_month || formatYearMonth());
  const months = Number(options.months || 12);

  if (!Number.isInteger(months) || months < 1 || months > 36) {
    throw badRequest('VALIDATION_ERROR', 'months must be an integer between 1 and 36');
  }

  const fromYearMonth = addMonthsToYearMonth(toYearMonth, -(months - 1));

  const { rows } = await query(
    `SELECT year_month, metric_code, value, last_updated
       FROM usage_aggregates_monthly
      WHERE tenant_id = $1
        AND year_month >= $2
        AND year_month <= $3
      ORDER BY year_month ASC, metric_code ASC`,
    [tenantId, fromYearMonth, toYearMonth]
  );

  const monthBuckets = new Map();
  for (let i = 0; i < months; i += 1) {
    const yearMonth = addMonthsToYearMonth(fromYearMonth, i);
    monthBuckets.set(yearMonth, {
      year_month: yearMonth,
      metrics: {},
      last_updated: null,
    });
  }

  for (const row of rows) {
    const bucket = monthBuckets.get(row.year_month);
    if (!bucket) continue;

    bucket.metrics[row.metric_code] = Number(row.value || 0);
    if (!bucket.last_updated || (row.last_updated && row.last_updated > bucket.last_updated)) {
      bucket.last_updated = row.last_updated;
    }
  }

  return {
    tenant_id: tenantId,
    from_year_month: fromYearMonth,
    to_year_month: toYearMonth,
    months: Array.from(monthBuckets.values()),
  };
}
