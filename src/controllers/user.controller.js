import * as users from '../services/user.service.js';

export async function create(req, res, next) {
  try {
    res.status(201).json(await users.createUser(req.body, req.auth.api_key_id, req.auth.tenant_id));
  } catch (err) {
    next(err);
  }
}

export async function get(req, res, next) {
  try {
    res.json(await users.getUser(req.params.id));
  } catch (err) {
    next(err);
  }
}

export async function patch(req, res, next) {
  try {
    res.json(await users.updateUser(req.params.id, req.body, req.auth.api_key_id));
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await users.deleteUser(req.params.id, req.auth.api_key_id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
