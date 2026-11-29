export interface FieldError {
    readonly field: string;
    readonly message: string;
}
export interface AppErrorOptions {
    /** Optional field-level detail, rendered as `errors[]`. */
    readonly errors?: readonly FieldError[];
    /** Original thrown value, preserved for logging. */
    readonly cause?: unknown;
}
export declare class AppError extends Error {
    readonly statusCode: number;
    readonly errors?: readonly FieldError[] | undefined;
    constructor(message: string, statusCode?: number, options?: AppErrorOptions);
}
export declare class BadRequestError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
export declare class ValidationError extends BadRequestError {
    constructor(errors: readonly FieldError[], message?: string);
}
/** 401 — missing, malformed, expired or invalid credentials. */
export declare class UnauthorizedError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
/** 403 — authenticated but not allowed to perform the action. */
export declare class ForbiddenError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
/** 404 — the requested resource does not exist. */
export declare class NotFoundError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
/** 409 — conflicting state or a violated unique constraint. */
export declare class ConflictError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
/** 500 — unexpected server failure. The message is never exposed. */
export declare class InternalServerError extends AppError {
    constructor(message?: string, options?: AppErrorOptions);
}
//# sourceMappingURL=AppError.d.ts.map