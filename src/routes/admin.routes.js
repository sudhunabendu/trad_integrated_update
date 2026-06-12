import { Router } from 'express';
import { requireApiKey, requireScope } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { adminTenantCreateSchema, contactPatchSchema } from '../validators/tenant.schema.js';
import * as t from '../controllers/tenant.controller.js';
const r=Router();
r.post('/admin/tenants', requireApiKey, requireScope('admin'), validate(adminTenantCreateSchema), t.create);
r.patch('/admin/tenants/:id/contact', requireApiKey, requireScope('admin'), validate(contactPatchSchema), t.updateContact);
export default r;
