const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  let status = error.status || error.statusCode || 500;
  let { message, errors } = error;

  if (error.type === 'entity.parse.failed') message = 'Request body is not valid JSON';
  if (error.name === 'ValidationError') {
    status = 400;
    errors = Object.fromEntries(Object.entries(error.errors).map(([k, v]) => [k, v.message]));
    message = 'Please correct the highlighted fields';
  }
  if (error.name === 'CastError') { status = 400; message = 'Invalid value supplied'; }
  if (status >= 500) {
    console.error(error);
    message = 'Something went wrong on the server. Please try again';
    errors = undefined;
  }
  res.status(status).json({ message, ...(errors && { errors }) });
}

module.exports = { notFound, errorHandler };
