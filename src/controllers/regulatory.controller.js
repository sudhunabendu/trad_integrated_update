import { query } from '../config/db.js';
export async function agencies(req,res,next){ try{ const {rows}=await query('SELECT * FROM agencies ORDER BY code'); res.json({ data:rows }); }catch(e){next(e);} }
export async function lists(req,res,next){ try{ const {rows}=await query('SELECT * FROM lists ORDER BY code'); res.json({ data:rows }); }catch(e){next(e);} }
export async function dimensions(req,res){ res.json({ data:['NAME_SIMILARITY','COUNTRY_RISK','ADDRESS_RISK','PRODUCT_SAFETY','HAZARD_TYPE','ENFORCEMENT_ACTIONS','HISTORICAL_ALERTS','EXTERNAL_REF'] }); }
export async function listUpdates(req,res,next){ try{ const {rows}=await query('SELECT * FROM list_updates ORDER BY updated_at DESC LIMIT 100'); res.json({ data:rows, rescreening_note:'TradeLenz does not auto-rescreen existing transactions when lists update. The ERP decides which records to re-screen.' }); }catch(e){next(e);} }
