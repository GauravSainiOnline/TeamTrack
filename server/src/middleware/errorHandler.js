export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Something went wrong';

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({ message });
}

export function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}
