import { createMarketplaceTenant, lookupMarketplaceTenant, archiveMarketplaceTenant } from '../services/marketplace.service.js';
export async function create(req,res,next){ try{ res.status(201).json(await createMarketplaceTenant(req.params.code, req.body, req.auth)); }catch(e){next(e);} }
export async function get(req,res,next){ try{ res.json(await lookupMarketplaceTenant(req.params.code, req.params.extRef, req.auth)); }catch(e){next(e);} }
export async function patch(req,res,next){ try{ res.json({ message:'Patch package/contact endpoint scaffolded. Add package renewal policy here.', code:req.params.code, external_reference_id:req.params.extRef }); }catch(e){next(e);} }
export async function remove(req,res,next){ try{ res.json(await archiveMarketplaceTenant(req.params.code, req.params.extRef, req.auth)); }catch(e){next(e);} }
