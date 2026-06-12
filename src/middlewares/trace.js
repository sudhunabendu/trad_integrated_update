import { id } from '../utils/ids.js';
export function trace(req, res, next) {
  req.trace_id = req.headers['x-trace-id'] || id('trc');
  res.setHeader('X-Trace-Id', req.trace_id);
  next();
}
