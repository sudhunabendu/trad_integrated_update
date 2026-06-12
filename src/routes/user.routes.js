import { Router } from 'express';
import { requireApiKey, requireScope } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { userCreateSchema, userPatchSchema } from '../validators/user.schema.js';
import * as users from '../controllers/user.controller.js';

const r = Router();

r.post('/users', requireApiKey, requireScope('admin'), validate(userCreateSchema), users.create);
r.get('/users/:id', requireApiKey, requireScope('admin'), users.get);
r.patch('/users/:id', requireApiKey, requireScope('admin'), validate(userPatchSchema), users.patch);
r.delete('/users/:id', requireApiKey, requireScope('admin'), users.remove);

export default r;
