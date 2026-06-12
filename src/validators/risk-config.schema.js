import Joi from 'joi';
export const riskConfigPatchSchema = Joi.object({
  config_name: Joi.string().max(120).optional(), match_threshold: Joi.number().min(0).max(1).optional(), min_name_score: Joi.number().min(0).max(1).optional(),
  dimension_weights: Joi.object().pattern(Joi.string(), Joi.number().min(0).max(1)).optional(),
  risk_thresholds: Joi.object({ blocked: Joi.number().required(), high: Joi.number().required(), medium: Joi.number().required(), low: Joi.number().required() }).optional(),
  hazard_severity: Joi.object().pattern(Joi.string(), Joi.number().min(0).max(1)).optional(),
  ai_features: Joi.object().pattern(Joi.string(), Joi.boolean()).optional()
});
