import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

import { ValidationError } from "../utils/app.error.js";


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

export function validateQuery<T>(schema: ZodType<T>) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.query);

        if (!result.success) {
            const errors = result.error.issues.map((issue) => ({
                field: issue.path.join(".") || "query",
                message: issue.message,
            }));

            next(new ValidationError(errors));
            return;
        }

        // Express 5 defines `req.query` as a getter-only property, so a plain
        // assignment throws. Redefine it on the request with the parsed value.
        Object.defineProperty(req, "query", {
            value: result.data,
            writable: true,
            configurable: true,
            enumerable: true,
        });
        next();
    };
}
