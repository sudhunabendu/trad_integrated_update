import { tx, query } from "../config/db.js";
import { env } from "../config/env.js";
import { id } from "../utils/ids.js";
import { hmac, makeApiKey } from "../utils/crypto.js";
import { badRequest,conflict, notFound } from "../utils/errors.js";

function hashPassword(password) {
  return hmac(
    password,
    env.USER_PASSWORD_HMAC_SECRET || env.API_KEY_HMAC_SECRET,
  );
}

function toSafeUser(row) {
  if (!row) return row;
  const { password, ...safe } = row;
  return safe;
}

async function createSystemAdminApiKey(client, user, tenantId) {
  const api_key = makeApiKey("tl_admin_");
  const api_key_id = id("key");
  const scopes = ["admin", "screening:read", "screening:write"];

  await client.query(
    `INSERT INTO api_keys(api_key_id, tenant_id, name, key_prefix, key_hash, scopes, created_at)
     VALUES($1, $2, $3, 'tl_admin_', $4, $5, now())`,
    [
      api_key_id,
      tenantId,
      `System admin key for ${user.email}`,
      hmac(api_key),
      JSON.stringify(scopes),
    ],
  );

  return {
    api_key_id,
    api_key,
    scopes,
    _note: "Save this key - it will not be returned again",
  };
}

// export async function createUser(body, actor = 'system', adminTenantId = null) {
//   const userId = id('usr');

//   try {
//     return await tx(async (client) => {
//       const { rows } = await client.query(
//         `INSERT INTO users(id, name, email, password, phone, role)
//          VALUES($1, $2, $3, $4, $5, $6)
//          RETURNING id, name, email, password, phone, role`,
//         [userId, body.name, body.email, hashPassword(body.password), body.phone || null, body.role]
//       );

//       const user = rows[0];
//       let admin_api_key = null;

//       if (user.role === 'system_admin') {
//         admin_api_key = await createSystemAdminApiKey(client, user, adminTenantId);
//       }

//       await client.query(
//         `INSERT INTO audit_events(event_id, event_type, actor_type, actor_id, entity_type, entity_id, metadata, created_at)
//          VALUES($1, 'user.created', 'admin_user', $2, 'user', $3, $4, now())`,
//         [id('evt'), actor, userId, JSON.stringify({ role: user.role, admin_api_key_generated: Boolean(admin_api_key) })]
//       );

//       return {
//         user: toSafeUser(user),
//         ...(admin_api_key ? { admin_api_key } : {})
//       };
//     });
//   } catch (err) {
//     if (err.code === '23505') throw conflict('Duplicate user email');
//     throw err;
//   }
// }

export async function createUser(body, actor = "system", adminTenantId = null) {
  const userId = id("usr");

  try {
    return await tx(async (client) => {
      // Check duplicate email/phone before insert
      const { rows: existing } = await client.query(
        `SELECT email, phone
         FROM users
         WHERE email = $1 OR phone = $2`,
        [body.email, body.phone],
      );

      if (existing.length) {
        if (existing[0].email === body.email) {
          throw conflict("Duplicate user email");
        }

        if (existing[0].phone === body.phone) {
          throw conflict("Duplicate user phone");
        }
      }

      const { rows } = await client.query(
        `INSERT INTO users(id, name, email, password, phone, role)
         VALUES($1, $2, $3, $4, $5, $6)
         RETURNING id, name, email, password, phone, role`,
        [
          userId,
          body.name,
          body.email,
          hashPassword(body.password),
          body.phone,
          body.role,
        ],
      );

      const user = rows[0];
      let admin_api_key = null;

      if (user.role === "system_admin") {
        admin_api_key = await createSystemAdminApiKey(
          client,
          user,
          adminTenantId,
        );
      }

      await client.query(
        `INSERT INTO audit_events(
          event_id,
          event_type,
          actor_type,
          actor_id,
          entity_type,
          entity_id,
          metadata,
          created_at
        )
        VALUES(
          $1,
          'user.created',
          'admin_user',
          $2,
          'user',
          $3,
          $4,
          now()
        )`,
        [
          id("evt"),
          actor,
          userId,
          JSON.stringify({
            role: user.role,
            admin_api_key_generated: Boolean(admin_api_key),
          }),
        ],
      );

      return {
        user: toSafeUser(user),
        ...(admin_api_key ? { admin_api_key } : {}),
      };
    });
  } catch (err) {
    if (err.code === "23505") {
      if (err.constraint === "users_email_key") {
        throw conflict("Duplicate user email");
      }

      if (err.constraint === "users_phone_key") {
        throw conflict("Duplicate user phone");
      }
    }

    throw err;
  }
}

export async function getUser(userId) {
  const { rows } = await query(
    "SELECT id, name, email, password, phone, role FROM users WHERE id=$1",
    [userId],
  );

  if (!rows[0]) throw notFound("User does not exist");
  return toSafeUser(rows[0]);
}

// export async function updateUser(userId, patch, actor = "system") {
//   const keys = Object.keys(patch);
//   const values = keys.map((key) =>
//     key === "password" ? hashPassword(patch[key]) : patch[key],
//   );
//   const sets = keys.map((key, index) => `${key}=$${index + 2}`).join(", ");

//   try {
//     const { rows } = await query(
//       `UPDATE users SET ${sets} WHERE id=$1 RETURNING id, name, email, password, phone, role`,
//       [userId, ...values],
//     );

//     if (!rows[0]) throw notFound("User does not exist");

//     await query(
//       `INSERT INTO audit_events(event_id, event_type, actor_type, actor_id, entity_type, entity_id, metadata, created_at)
//        VALUES($1, 'user.updated', 'admin_user', $2, 'user', $3, $4, now())`,
//       [id("evt"), actor, userId, JSON.stringify({ fields_changed: keys })],
//     );

//     return toSafeUser(rows[0]);
//   } catch (err) {
//     if (err.code === "23505") throw conflict("Duplicate user email");
//     throw err;
//   }
// }

export async function updateUser(userId, patch, actor = "system") {
  const keys = Object.keys(patch);

  if (!keys.length) {
    throw badRequest("No fields provided for update");
  }

  try {
    // Check duplicate email/phone before update
    if (patch.email || patch.phone) {
      const conditions = [];
      const params = [userId];
      let idx = 2;

      if (patch.email) {
        conditions.push(`email = $${idx++}`);
        params.push(patch.email);
      }

      if (patch.phone) {
        conditions.push(`phone = $${idx++}`);
        params.push(patch.phone);
      }

      const { rows: existing } = await query(
        `SELECT id, email, phone
         FROM users
         WHERE id <> $1
           AND (${conditions.join(" OR ")})`,
        params
      );

      if (existing.length) {
        const duplicate = existing[0];

        if (patch.email && duplicate.email === patch.email) {
          throw conflict("Duplicate user email");
        }

        if (patch.phone && duplicate.phone === patch.phone) {
          throw conflict("Duplicate user phone");
        }
      }
    }

    const values = keys.map((key) =>
      key === "password" ? hashPassword(patch[key]) : patch[key]
    );

    const sets = keys
      .map((key, index) => `${key}=$${index + 2}`)
      .join(", ");

    const { rows } = await query(
      `UPDATE users
       SET ${sets}
       WHERE id = $1
       RETURNING id, name, email, password, phone, role`,
      [userId, ...values]
    );

    if (!rows[0]) {
      throw notFound("User does not exist");
    }

    await query(
      `INSERT INTO audit_events(
         event_id,
         event_type,
         actor_type,
         actor_id,
         entity_type,
         entity_id,
         metadata,
         created_at
       )
       VALUES(
         $1,
         'user.updated',
         'admin_user',
         $2,
         'user',
         $3,
         $4,
         now()
       )`,
      [
        id("evt"),
        actor,
        userId,
        JSON.stringify({
          fields_changed: keys,
        }),
      ]
    );

    return toSafeUser(rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      if (err.constraint === "users_email_key") {
        throw conflict("Duplicate user email");
      }

      if (err.constraint === "users_phone_key") {
        throw conflict("Duplicate user phone");
      }

      throw conflict("Duplicate user");
    }

    throw err;
  }
}

export async function deleteUser(userId, actor = "system") {
  const { rowCount } = await query("DELETE FROM users WHERE id=$1", [userId]);

  if (!rowCount) throw notFound("User does not exist");

  await query(
    `INSERT INTO audit_events(event_id, event_type, actor_type, actor_id, entity_type, entity_id, metadata, created_at)
     VALUES($1, 'user.deleted', 'admin_user', $2, 'user', $3, $4, now())`,
    [id("evt"), actor, userId, JSON.stringify({ deleted: true })],
  );
}
