import { z } from "zod";

/** Accepts a number or a numeric string; rejects everything else. */
const positiveInteger = z.preprocess(
    (value) =>
        typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value,
    z
        .number({ message: "Must be a whole number" })
        .int({ message: "Must be a whole number" })
        .positive({ message: "Must be greater than 0" }),
);

const priceAmount = z.preprocess(
    (value) =>
        typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))
            ? Number(value)
            : value,
    z
        .number({ message: "Must be a number" })
        .finite({ message: "Must be a finite number" })
        .min(0, { message: "Must be 0 or greater" })
        .max(99_999_999.99, { message: "Price is too large" }),
);

/** Accepts an ISO 8601 string (or a Date) and normalizes it to a `Date`. */
const eventDate = z.unknown().transform((value, ctx) => {
    if (typeof value !== "string" && !(value instanceof Date)) {
        ctx.addIssue({ code: "custom", message: "Must be an ISO 8601 date string" });
        return z.NEVER;
    }

    const parsed = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({ code: "custom", message: "Must be a valid ISO 8601 date string" });
        return z.NEVER;
    }

    return parsed;
});

const eventFields = {
    title: z
        .string({ message: "Title is required" })
        .trim()
        .min(1, { message: "Title is required" })
        .max(200, { message: "Title must be at most 200 characters" }),

    description: z
        .string({ message: "Description is required" })
        .trim()
        .min(1, { message: "Description is required" })
        .max(5_000, { message: "Description must be at most 5000 characters" }),

    category: z
        .string({ message: "Category is required" })
        .trim()
        .min(1, { message: "Category is required" })
        .max(60, { message: "Category must be at most 60 characters" }),

    date: eventDate,

    location: z
        .string({ message: "Location is required" })
        .trim()
        .min(1, { message: "Location is required" })
        .max(255, { message: "Location must be at most 255 characters" }),

    total_seats: positiveInteger,

    price: priceAmount,
};

export const createEventSchema = z.object(eventFields);

/** All fields optional, but at least one must be present. */
export const updateEventSchema = z
    .object(eventFields)
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
        message: "At least one field must be provided",
    });

/** `GET /api/v1/events?search=…` — an empty value behaves like "no search". */
export const listEventsQuerySchema = z.object({
    search: z.preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
        z
            .string({ message: "Search must be a string" })
            .trim()
            .max(200, { message: "Search must be at most 200 characters" })
            .optional(),
    ),
});

export type CreateEventPayload = z.infer<typeof createEventSchema>;
export type UpdateEventPayload = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;