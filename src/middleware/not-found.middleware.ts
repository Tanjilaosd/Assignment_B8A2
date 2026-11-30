import type { Request, Response } from "express";

/** Unmatched route → the standard 404 error envelope. */
export const notFoundHandler = (_req: Request, res: Response): void => {
    res.status(404).json({ success: false, message: "Route not found" });
};
