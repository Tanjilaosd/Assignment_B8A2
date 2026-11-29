export class AppError extends Error {
    statusCode;
    errors;
    constructor(message, statusCode = 500, options = {}) {
        super(message, options.cause === undefined ? undefined : { cause: options.cause });
        this.name = new.target.name;
        this.statusCode = statusCode;
        this.errors = options.errors;
        Error.captureStackTrace(this, new.target);
    }
}
export class BadRequestError extends AppError {
    constructor(message = "Bad request", options = {}) {
        super(message, 400, options);
    }
}
export class ValidationError extends BadRequestError {
    constructor(errors, message = "Validation Error") {
        super(message, { errors });
    }
}
/** 401 — missing, malformed, expired or invalid credentials. */
export class UnauthorizedError extends AppError {
    constructor(message = "Unauthorized", options = {}) {
        super(message, 401, options);
    }
}
/** 403 — authenticated but not allowed to perform the action. */
export class ForbiddenError extends AppError {
    constructor(message = "Forbidden", options = {}) {
        super(message, 403, options);
    }
}
/** 404 — the requested resource does not exist. */
export class NotFoundError extends AppError {
    constructor(message = "Not found", options = {}) {
        super(message, 404, options);
    }
}
/** 409 — conflicting state or a violated unique constraint. */
export class ConflictError extends AppError {
    constructor(message = "Conflict", options = {}) {
        super(message, 409, options);
    }
}
/** 500 — unexpected server failure. The message is never exposed. */
export class InternalServerError extends AppError {
    constructor(message = "Internal server error", options = {}) {
        super(message, 500, options);
    }
}
//# sourceMappingURL=AppError.js.map