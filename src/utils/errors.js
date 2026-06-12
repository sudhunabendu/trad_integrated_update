export class HttpError extends Error {
  constructor(status, error, message, details = undefined) {
    super(message);
    this.status = status;
    this.error = error;
    this.details = details;
  }
}
export const badRequest = (code, message, details) => new HttpError(400, code, message, details);
export const unauthorized = (message = 'Missing or invalid API key') => new HttpError(401, 'UNAUTHORIZED', message);
export const forbidden = (code = 'FORBIDDEN', message = 'Forbidden') => new HttpError(403, code, message);
export const notFound = (message = 'Resource does not exist') => new HttpError(404, 'NOT_FOUND', message);
export const conflict = (message = 'Resource already exists') => new HttpError(409, 'ALREADY_EXISTS', message);
