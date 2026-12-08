export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

export const errorHandler = (err, req, res, next) => {
  // Request body was not valid JSON
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON body" });
  }

  // Mongoose schema validation
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      })),
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  // Bad ObjectId in a URL, such as /tickets/abc
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid id" });
  }

  console.error("Unhandled error:", err.message);
  res.status(500).json({
    success: false,
    message: "Something went wrong on the server",
  });
};