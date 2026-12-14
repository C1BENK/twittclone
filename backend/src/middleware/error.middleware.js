export const notFound = (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (error, _req, res, _next) => {
  console.error("Unhandled error:", error);

  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map((item) => item.message);
    return res.status(400).json({ error: errors[0] || "Validation failed", errors });
  }

  if (error.name === "CastError") {
    return res.status(400).json({ error: "Invalid identifier" });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || "field";
    return res.status(409).json({ error: `${field} already exists` });
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Image must be smaller than 4MB" });
  }

  if (error.name === "MulterError") {
    return res.status(400).json({ error: error.message });
  }

  if (error.message === "Only image files are allowed") {
    return res.status(400).json({ error: error.message });
  }

  const status = error.status || error.statusCode || 500;
  return res.status(status).json({
    error: status === 500 ? "Internal server error" : error.message,
  });
};
