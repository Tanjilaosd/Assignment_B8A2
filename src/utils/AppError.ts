/**
 * Central application error type.
 *
 * Every *expected* failure (validation, auth, business rules) is thrown as an
 * `AppError` and rendered by the error middleware using the assignment's error
 * envelope. Anything else is treated as a bug, logged with its stack, and
 * reported to the client as a generic 500 so internals never leak.
 */

/** A single field-level validation failure. */
export interface FieldError {
    readonly field: string;
    readonly message: string;
}

/** Constructor options accepted by every error subclass. */
export interface AppErrorOptions {
    /** Optional field-level detail, rendered as `errors[]`. */
    readonly errors?: readonly FieldError[];
    /** Original thrown value, preserved for logging. */
    readonly cause?: unknown;
}

/** Base class for all expected application errors. */
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly errors?: readonly FieldError[] | undefined;

    public constructor(message: string, statusCode = 500, options: AppErrorOptions = {}) {
        super(message, options.cause === undefined ? undefined : { cause: options.cause });
        this.name = new.target.name;
        this.statusCode = statusCode;
        this.errors = options.errors;
        Error.captureStackTrace(this, new.target);
    }
}

/** 400 — malformed or semantically invalid request. */
export class BadRequestError extends AppError {
    public constructor(message = "Bad request", options: AppErrorOptions = {}) {
        super(message, 400, options);
    }
}

/** 400 — payload failed schema validation. Carries field-level detail. */
export class ValidationError extends BadRequestError {
    public constructor(errors: readonly FieldError[], message = "Validation Error") {
        super(message, { errors });
    }
}

/** 401 — missing, malformed, expired or invalid credentials. */
export class UnauthorizedError extends AppError {
    public constructor(message = "Unauthorized", options: AppErrorOptions = {}) {
        super(message, 401, options);
    }
}

/** 403 — authenticated but not allowed to perform the action. */
export class ForbiddenError extends AppError {
    public constructor(message = "Forbidden", options: AppErrorOptions = {}) {
        super(message, 403, options);
    }
}

/** 404 — the requested resource does not exist. */
export class NotFoundError extends AppError {
    public constructor(message = "Not found", options: AppErrorOptions = {}) {
        super(message, 404, options);
    }
}

/** 409 — conflicting state or a violated unique constraint. */
export class ConflictError extends AppError {
    public constructor(message = "Conflict", options: AppErrorOptions = {}) {
        super(message, 409, options);
    }
}

/** 500 — unexpected server failure. The message is never exposed. */
export class InternalServerError extends AppError {
    public constructor(message = "Internal server error", options: AppErrorOptions = {}) {
        super(message, 500, options);
    }
}