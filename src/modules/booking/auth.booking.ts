
import { z } from "zod";


const positiveInteger = z.preprocess(
    (value) =>
        typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value,
    z
        .number({ message: "Must be a whole number" })
        .int({ message: "Must be a whole number" })
        .positive({ message: "Must be greater than 0" }),
);

export const createBookingSchema = z.object({
    event_id: positiveInteger,
    tickets_booked: positiveInteger,
});

export type CreateBookingPayload = z.infer<typeof createBookingSchema>;