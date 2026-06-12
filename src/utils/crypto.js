import crypto from 'crypto';
import { env } from '../config/env.js';

export function hmac(value, secret = env.API_KEY_HMAC_SECRET) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}
export function timingSafeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
export function makeApiKey(prefix) {
  return `${prefix}${crypto.randomBytes(24).toString('hex')}`;
}
export function signWebhook(body, secret) {
  return `sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`;
}
