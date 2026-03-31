export function notFoundHandler(req, res) {
  res.status(404).json({
    statusCode: 404,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
    error: {
      message: `Cannot ${req.method} ${req.originalUrl}`,
      statusCode: 404,
    },
  });
}

export function errorHandler(error, req, res, _next) {
  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    statusCode,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
    error: {
      message: error.message || "Internal server error",
      statusCode,
    },
  });
}
