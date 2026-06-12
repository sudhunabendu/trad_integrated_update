import { query } from "../config/db.js";
import { id } from "../utils/ids.js";
import { badRequest } from "../utils/errors.js";
export function validateWebhookUrl(target_url) {
  const u = new URL(target_url);
  if (u.protocol !== "https:")
    throw badRequest("INVALID_WEBHOOK_URL", "Webhook URL must use HTTPS");
  if (
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(
      u.hostname,
    )
  )
    throw badRequest(
      "INVALID_WEBHOOK_URL",
      "Webhook URL blocked by SSRF policy",
    );
}
export async function createWebhook(tenantId, body) {
  if (!["list.updated", "screening.completed"].includes(body.event_type))
    throw badRequest("INVALID_EVENT_TYPE", "Unknown webhook event_type");
  validateWebhookUrl(body.target_url);
  const whId = id("wh");
  await query(
    "INSERT INTO webhooks(webhook_id,tenant_id,event_type,target_url,hmac_secret,description,status,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,now(),now())",
    [
      whId,
      tenantId,
      body.event_type,
      body.target_url,
      body.hmac_secret || null,
      body.description || null,
      "active",
    ],
  );
  return { webhook_id: whId, ...body, status: "active" };
}
export async function listWebhooks(tenantId) {
  const { rows } = await query(
    "SELECT webhook_id, tenant_id, event_type, target_url, description, status, created_at, updated_at FROM webhooks WHERE tenant_id=$1",
    [tenantId],
  );
  return rows;
}
