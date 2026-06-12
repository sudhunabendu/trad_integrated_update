import { id } from '../utils/ids.js';
import { query } from '../config/db.js';
import { logger } from '../config/logger.js';

export function metering(req, res, next) {
  const started = Date.now();
  res.on('finish', async () => {
    if (!req.path.startsWith('/v1/')) return;
    try {
      await query(`INSERT INTO api_call_logs(api_call_id, tenant_id, api_key_id, request_timestamp, http_method, endpoint, http_status, response_time_ms, subject_count, match_count, ai_features_used, trace_id, error_code)
      VALUES($1,$2,$3,now(),$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [
        id('acl'), req.auth?.tenant_id || null, req.auth?.api_key_id || null, req.method, req.route?.path ? req.baseUrl + req.route.path : req.path,
        res.statusCode, Date.now()-started, req.metering?.subject_count || null, req.metering?.match_count || null, req.metering?.ai_features_used || null, req.trace_id, req.metering?.error_code || null
      ]);
    } catch (err) { logger.warn({ err }, 'best-effort metering failed'); }
  });
  next();
}
