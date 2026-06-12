import { Router } from 'express';
import { requireApiKey, requireScope } from '../middlewares/auth.js';
import * as billing from '../controllers/billing.controller.js';

const r = Router();

// PRD 4.9.7 platform billing export path.
r.get('/admin/api/billing/report', requireApiKey, requireScope('admin'), billing.billingReport);

export default r;
