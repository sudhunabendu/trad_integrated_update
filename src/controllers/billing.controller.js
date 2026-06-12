import { buildBillingReportCsv } from '../services/billing.service.js';

export async function billingReport(req, res, next) {
  try {
    const report = await buildBillingReportCsv({ year_month: req.query.year_month });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
    res.status(200).send(report.csv);
  } catch (err) {
    next(err);
  }
}
