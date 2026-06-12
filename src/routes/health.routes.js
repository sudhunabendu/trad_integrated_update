import { Router } from 'express';
import client from 'prom-client';
import { query } from '../config/db.js';
const r=Router();
client.collectDefaultMetrics();
r.get('/healthz', (req,res)=>res.json({status:'ok'}));
r.get('/readyz', async (req,res,next)=>{ try{ await query('SELECT 1'); res.json({status:'ready'}); }catch(e){ next(e); } });
r.get('/metrics', async (req,res)=>{ res.set('Content-Type', client.register.contentType); res.end(await client.register.metrics()); });
export default r;
