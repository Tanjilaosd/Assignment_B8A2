import type { NextFunction, Request, Response } from "express";

const jwtErrorNames = ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"];

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error(err.stack);

  const statusCode = jwtErrorNames.includes(err?.name)
    ? 401
    : err?.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};

export default globalErrorHandler;
