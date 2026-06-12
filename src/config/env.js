import dotenv from 'dotenv';
import Joi from 'joi';

dotenv.config();

const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().default(3000),
  CORS_ORIGIN: Joi.string().allow('').when('NODE_ENV', { is: 'production', then: Joi.string().uri().required() }),
  DATABASE_URL: Joi.string().required(),
  REDIS_URL: Joi.string().default('redis://localhost:6379'),
  API_KEY_HMAC_SECRET: Joi.string().min(32).required(),
  ADMIN_SESSION_SECRET: Joi.string().min(32).required(),
  ANTHROPIC_API_KEY: Joi.string().allow('').optional(),
  AI_TIMEOUT_MS: Joi.number().default(8000),
  ALERT_EMAIL_ENABLED: Joi.boolean().truthy('true').falsy('false').default(false),
  ALERT_EMAIL_TO: Joi.string().email().allow('').optional(),
  SMTP_HOST: Joi.string().allow('').optional(),
  SMTP_PORT: Joi.number().default(587),
  SMTP_USER: Joi.string().allow('').optional(),
  SMTP_PASS: Joi.string().allow('').optional(),
  INGESTION_DRY_RUN: Joi.boolean().truthy('true').falsy('false').default(true),
  MONITOR_INTERVAL_HOURS: Joi.number().default(6),
  MAX_PARTIES_PER_TX: Joi.number().default(500),
  MAX_PRODUCTS_PER_TX: Joi.number().default(500),
  LOG_LEVEL: Joi.string().default('info')
}).unknown(true);

const { value, error } = schema.validate(process.env, { abortEarly: false });
if (error) throw new Error(`Environment validation failed: ${error.message}`);
if (value.NODE_ENV === 'production' && value.CORS_ORIGIN === '*') {
  throw new Error('CORS_ORIGIN cannot be wildcard in production');
}
export const env = value;
