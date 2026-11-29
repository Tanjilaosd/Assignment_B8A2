import type { NextFunction, Request, Response } from "express";

const jwtErrorNames = ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"];

const globalErrorHandler = (
    err: any,
    _req: Request,
    res: Response,
    _next: NextFunction,
) => {
    console.error(err?.stack ?? err);

    const statusCode = jwtErrorNames.includes(err?.name)
        ? 401
        : err?.statusCode || 500;

    const body: Record<string, unknown> = {
        success: false,
        // Never expose internal details for unexpected 5xx failures.
        message:
            statusCode >= 500
                ? "Internal server error"
                : err?.message || "Something went wrong",
    };

    if (Array.isArray(err?.errors) && err.errors.length > 0) {
        body.errors = err.errors;
    }

    res.status(statusCode).json(body);
};

export default globalErrorHandler;
