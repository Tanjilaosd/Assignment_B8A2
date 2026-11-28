import type { AuthUser } from "../modules/auth/auth.types.js";

declare global {
    namespace Express {
        interface Request {
            /** Set by the `authenticate` middleware after a valid token is verified. */
            user?: AuthUser;
        }
    }
}

export {};
