import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

import { ValidationError } from "../utils/AppError.js";

/**
 * Validates and replaces `req.body` with the parsed (and coerced) value.
 * On failure it forwards a `ValidationError` (400) with field-level details.
 */
export function validateBody<T>(schema: ZodType<T>) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join(".") || "body",
                message: issue.message,
            }));

            next(new ValidationError(errors));
            return;
        }

        req.body = result.data;
        next();
    };
}
