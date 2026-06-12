import { logger } from '../config/logger.js';
export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Resource does not exist' });
}
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) logger.error({ err, trace_id: req.trace_id }, 'request failed');
  res.status(status).json({ error: err.error || 'INTERNAL_ERROR', message: err.message || 'Unexpected server error', ...(err.details ? { details: err.details } : {}) });
}
