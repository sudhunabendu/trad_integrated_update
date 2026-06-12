import Joi from 'joi';

export const userCreateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  email: Joi.string().trim().lowercase().email().max(200).required(),
  password: Joi.string().min(8).max(200).required(),
  phone: Joi.string().trim().max(20).allow(null, '').optional(),
  role: Joi.string().valid('system_admin', 'tenant_admin').required()
});

export const userPatchSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).optional(),
  email: Joi.string().trim().lowercase().email().max(200).optional(),
  password: Joi.string().min(8).max(200).optional(),
  phone: Joi.string().trim().max(20).allow(null, '').optional(),
  role: Joi.string().valid('system_admin', 'tenant_admin').optional()
}).min(1);
