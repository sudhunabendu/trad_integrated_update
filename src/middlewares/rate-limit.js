
import { redis } from '../config/redis.js';
export async function rateLimit(req,res,next){
 try{
  const api=req.auth?.api_key_id||'anon';
  const tenant=req.auth?.tenant_id||'anon';
  const s=Math.floor(Date.now()/1000), m=Math.floor(Date.now()/60000);
  const keys=[`rk:${api}:${s}`,`rm:${api}:${m}`,`tk:${tenant}:${s}`,`tm:${tenant}:${m}`];
  const vals=await Promise.all(keys.map(k=>redis.incr(k)));
  await Promise.all([redis.expire(keys[0],2),redis.expire(keys[1],61),redis.expire(keys[2],2),redis.expire(keys[3],61)]);
  if(vals[0]>100||vals[1]>1000||vals[2]>500||vals[3]>5000) return res.status(429).json({error:'RATE_LIMIT_EXCEEDED'});
  next();
 }catch(e){next(e)}
}
