import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { config } from "../config/env.js";
import type { AuthUser, UserRole } from "../modules/auth/auth.types.js";
import { ForbiddenError, UnauthorizedError } from "../utils/app.error.js";

/** Reads the raw token from `Authorization: Bearer <token>` (or a bare token). */
function getToken(header: string | undefined): string {
    if (!header) {
        throw new UnauthorizedError("Authentication token is required");
    }

    const token = header.replace(/^bearer\s+/i, "").trim();

    if (!token) {
        throw new UnauthorizedError("Invalid or malformed authentication token");
    }

    return token;
}

/** Verifies the JWT and narrows its payload to `AuthUser`. */
function verifyToken(token: string): AuthUser {
    let payload: unknown;

    try {
        payload = jwt.verify(token, config.JWT_SECRET);
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new UnauthorizedError("Authentication token has expired");
        }
        throw new UnauthorizedError("Invalid or malformed authentication token");
    }

    if (typeof payload !== "object" || payload === null) {
        throw new UnauthorizedError("Invalid authentication token payload");
    }

    const data = payload as { id?: unknown; role?: unknown };
    const id = Number(data.id);

    if (!Number.isInteger(id) || id <= 0) {
        throw new UnauthorizedError("Invalid authentication token payload");
    }

    if (data.role !== "attendee" && data.role !== "organizer") {
        throw new UnauthorizedError("Invalid authentication token payload");
    }

    return { id, role: data.role };
}

/** Requires a valid token and attaches the decoded user to `req.user`. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
    try {
        const token = getToken(req.headers.authorization);
        req.user = verifyToken(token);
        next();
    } catch (error) {
        next(error);
    }
}

/** Requires `req.user` to have one of the given roles. */
export function requireRole(...roles: UserRole[]) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            next(new UnauthorizedError("Authentication is required"));
            return;
        }

        if (!roles.includes(req.user.role)) {
            next(new ForbiddenError(`This action requires the ${roles.join(" or ")} role`));
            return;
        }

        next();
    };
}

/** Returns the authenticated user or throws if the route was not guarded. */
export function getAuthUser(req: Request): AuthUser {
    if (!req.user) {
        throw new UnauthorizedError("Authentication is required");
    }
    return req.user;
}
