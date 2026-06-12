import { query } from "../config/db.js";
import { id } from "../utils/ids.js";
export async function audit(
  event_type,
  actor_type,
  actor_id,
  tenant_id,
  metadata = {},
) {
  return query(
    "INSERT INTO audit_events(event_id,event_type,actor_type,actor_id,tenant_id,metadata,created_at) VALUES($1,$2,$3,$4,$5,$6,now())",
    [
      id("aud"),
      event_type,
      actor_type,
      actor_id,
      tenant_id,
      JSON.stringify(metadata),
    ],
  );
}
