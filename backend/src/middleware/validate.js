import { ApiError } from './auth.js';

/**
 * Returns middleware that validates req[source] against a Joi schema.
 * Usage: validate(schema, 'body')
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map((d) => d.message);
      return next(new ApiError(400, 'Validation failed', details));
    }
    req[source] = value;
    next();
  };
}
