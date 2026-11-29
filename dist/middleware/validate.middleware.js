import jwt from "jsonwebtoken";
import { ForbiddenError, UnauthorizedError } from "../utils/AppError.js";
import { config } from "../config/env.js";
// ১. হেডার থেকে টোকেন বের করা
function getToken(header) {
    if (!header) {
        throw new UnauthorizedError("Authentication token is required");
    }
    // "Bearer abc123" হলে শুধু "abc123" নেবে, নাহলে পুরোটাই টোকেন
    const token = header.replace(/^bearer\s+/i, "").trim();
    if (!token) {
        throw new UnauthorizedError("Invalid or malformed authentication token");
    }
    return token;
}
// ২. টোকেন যাচাই করা
function verifyToken(token) {
    let payload;
    try {
        payload = jwt.verify(token, config.JWT_SECRET);
    }
    catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new UnauthorizedError("Authentication token has expired");
        }
        throw new UnauthorizedError("Invalid or malformed authentication token");
    }
    // payload একটা object কিনা চেক
    if (typeof payload !== "object" || payload === null) {
        throw new UnauthorizedError("Invalid authentication token payload");
    }
    // এখন TypeScript জানে এটা object, তাই key দিয়ে পড়তে পারি
    const data = payload;
    const id = Number(data.id);
    if (!Number.isInteger(id) || id <= 0) {
        throw new UnauthorizedError("Invalid authentication token payload");
    }
    if (data.role !== "attendee" && data.role !== "organizer") {
        throw new UnauthorizedError("Invalid authentication token payload");
    }
    return { id, role: data.role };
}
// ৩. লগইন চেক করার middleware
export function authenticate(req, _res, next) {
    try {
        const token = getToken(req.headers.authorization);
        req.user = verifyToken(token);
        next();
    }
    catch (error) {
        next(error);
    }
}
// ৪. role চেক করার middleware
export function requireRole(...roles) {
    return (req, _res, next) => {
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
// ৫. কন্ট্রোলারে লগইন করা ইউজার পাওয়া
export function getAuthUser(req) {
    if (!req.user) {
        throw new UnauthorizedError("Authentication is required");
    }
    return req.user;
}
//# sourceMappingURL=validate.middleware.js.map