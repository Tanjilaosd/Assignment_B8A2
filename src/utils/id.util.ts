import { BadRequestError } from "./app.error.js";

/**
 * Parses a positive integer route parameter (e.g. `/bookings/:id`).
 * Throws a `400` `BadRequestError` for anything that is not a positive integer.
 */
export function parseIdParam(
    value: string | string[] | undefined,
    resource = "resource",
): number {
    if (Array.isArray(value) || value === undefined || !/^\d+$/.test(value.trim())) {
        throw new BadRequestError(`Invalid ${resource} id`);
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new BadRequestError(`Invalid ${resource} id`);
    }

    return id;
}
