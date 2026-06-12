import { badRequest } from '../utils/errors.js';
export const validate = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property], { abortEarly: false, stripUnknown: true });
  if (error) return next(badRequest('VALIDATION_ERROR', 'Missing or invalid fields', error.details.map(d => ({ path: d.path.join('.'), message: d.message }))));
  req[property] = value;
  next();
};
