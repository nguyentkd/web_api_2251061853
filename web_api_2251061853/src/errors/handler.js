class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status || 500;
    this.details = details;
  }
}

const notFound = (req, res, next) => {
  next(new ApiError(404, 'Not Found'));
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  
  let error = err;
  if (!err || typeof err !== 'object') {
    error = new Error(String(err));
  }
  
  const status = error.status || 500;
  const payload = {
    success: false,
    message: error.message || 'Internal Server Error',
  };
  if (error.details) payload.details = error.details;
  if (process.env.NODE_ENV === 'development' && error.stack) {
    payload.stack = error.stack;
  }
  
  try {
    res.status(status).json(payload);
  } catch (e) {
    console.error('Error sending response:', e.message);
    res.status(500).end('Internal Server Error');
  }
};

module.exports = { ApiError, errorHandler, notFound };
