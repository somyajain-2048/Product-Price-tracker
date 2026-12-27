export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const formatErrorMessage = (error) => {
  if (!error) return "Something went wrong";

  // Zod validation error
  if (error.name === "ZodError" && Array.isArray(error.issues)) {
    return error.issues.map((issue) => issue.message).join(", ");
  }

  // Mongoose invalid ObjectId
  if (error.name === "CastError") {
    return `Invalid ${error.path || "ID"} format`;
  }

  // Mongoose duplicate key
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || "field";
    return `${field} already exists`;
  }

  return error.message || "Internal Server Error";
};

export const getHttpStatus = (error, defaultStatus = 400) => {
  if (error?.statusCode) return error.statusCode;
  if (error?.status) return error.status;
  if (error?.name === "ZodError" || error?.name === "CastError" || error?.code === 11000) {
    return 400;
  }
  if (/not found/i.test(error?.message || "")) return 404;
  if (/blocked|captcha|rate.?limit|429|503/i.test(error?.message || "")) return 503;
  if (/timed? ?out/i.test(error?.message || "")) return 504;
  return defaultStatus;
};

export const sendErrorResponse = (res, error, defaultStatus = 400) => {
  const status = getHttpStatus(error, defaultStatus);
  const message = formatErrorMessage(error);
  return res.status(status).json({ error: message });
};
