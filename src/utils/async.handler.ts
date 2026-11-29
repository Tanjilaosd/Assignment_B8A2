import type { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Wraps an async route handler so a rejected promise reaches Express's error
 * middleware instead of becoming an unhandled rejection.
 */
export const asyncHandler = (handler: AsyncHandler): RequestHandler => {
    return (req, res, next): void => {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
};
