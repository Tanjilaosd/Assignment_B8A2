import type { NextFunction, Request, Response } from "express";
import type { AuthUser, UserRole } from "../modules/auth/auth.types.js";
export declare function authenticate(req: Request, _res: Response, next: NextFunction): void;
export declare function requireRole(...roles: UserRole[]): (req: Request, _res: Response, next: NextFunction) => void;
export declare function getAuthUser(req: Request): AuthUser;
//# sourceMappingURL=validate.middleware.d.ts.map