import { Router } from 'express';
import { requireApiKey, requireScope } from '../middlewares/auth.js';
import * as c from '../controllers/regulatory.controller.js';
const r=Router();
r.get('/regulatory/agencies', requireApiKey, requireScope('screening:read'), c.agencies);
r.get('/regulatory/lists', requireApiKey, requireScope('screening:read'), c.lists);
r.get('/regulatory/dimensions', requireApiKey, requireScope('screening:read'), c.dimensions);
r.get('/regulatory/list-updates', requireApiKey, requireScope('screening:read'), c.listUpdates);
export default r;
