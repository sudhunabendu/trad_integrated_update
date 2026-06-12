import { createWebhook, listWebhooks } from '../services/webhook.service.js';
import { query } from '../config/db.js';
export async function list(req,res,next){ try{ res.json({ data: await listWebhooks(req.params.id) }); }catch(e){next(e);} }
export async function create(req,res,next){ try{ res.status(201).json(await createWebhook(req.params.id, req.body)); }catch(e){next(e);} }
export async function patch(req,res,next){ try{ await query('UPDATE webhooks SET target_url=COALESCE($3,target_url), description=COALESCE($4,description), updated_at=now() WHERE tenant_id=$1 AND webhook_id=$2', [req.params.id, req.params.whId, req.body.target_url || null, req.body.description || null]); res.json({ webhook_id:req.params.whId, status:'updated' }); }catch(e){next(e);} }
export async function remove(req,res,next){ try{ await query('DELETE FROM webhooks WHERE tenant_id=$1 AND webhook_id=$2',[req.params.id, req.params.whId]); res.status(204).end(); }catch(e){next(e);} }
