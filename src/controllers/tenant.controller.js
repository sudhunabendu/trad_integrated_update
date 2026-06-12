import { query } from '../config/db.js';
import { getTenant, createAdminTenant, updateApiCallerContact } from '../services/tenant.service.js';
import { issueTenantKey, revokeKey } from '../services/api-key.service.js';
import { getTenantUsageHistory } from '../services/usage.service.js';
export async function get(req,res,next){ try{ res.json(await getTenant(req.params.id)); }catch(e){next(e);} }
export async function create(req,res,next){ try{ res.status(201).json(await createAdminTenant(req.body, req.auth.api_key_id)); }catch(e){next(e);} }
export async function updateContact(req,res,next){ try{ res.json(await updateApiCallerContact(req.params.id, req.body, req.auth.api_key_id)); }catch(e){next(e);} }
export async function issueKey(req,res,next){ try{ res.status(201).json(await issueTenantKey({ tenant_id:req.params.id, name:req.body.name, scopes:req.body.scopes })); }catch(e){next(e);} }
export async function deleteKey(req,res,next){ try{ await revokeKey(req.params.id, req.params.keyId); res.status(204).end(); }catch(e){next(e);} }
export async function usageCurrent(req,res,next){ try{ const ym=new Date().toISOString().slice(0,7); const {rows}=await query('SELECT metric_code,value,last_updated FROM usage_aggregates_monthly WHERE tenant_id=$1 AND year_month=$2',[req.params.id,ym]); res.json({ tenant_id:req.params.id, year_month:ym, metrics:rows }); }catch(e){next(e);} }
export async function usageHistory(req,res,next){ try{ res.json(await getTenantUsageHistory(req.params.id, { months: req.query.months ? Number(req.query.months) : 12, to_year_month: req.query.to_year_month })); }catch(e){next(e);} }
export async function apiCalls(req,res,next){ try{ const {rows}=await query('SELECT api_call_id,request_timestamp,http_method,endpoint,http_status,response_time_ms,subject_count,match_count,trace_id,error_code FROM api_call_logs WHERE tenant_id=$1 ORDER BY request_timestamp DESC LIMIT 100',[req.params.id]); res.json({ data:rows }); }catch(e){next(e);} }
