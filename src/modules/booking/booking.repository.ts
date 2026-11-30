import type { Queryable } from "../../config/db.js";
import type { BookingRow, BookingWithEventRow } from "./booking.types.js";

const BOOKING_COLUMNS = [
    "id",
    "event_id",
    "attendee_id",
    "tickets_booked",
    "total_price",
    "status",
    "created_at",
    "updated_at",
].join(", ");

export const bookingRepository = {
    create: async (
        db: Queryable,
        input: { eventId: number; attendeeId: number; tickets: number; totalPrice: string },
    ): Promise<BookingRow> => {
        const result = await db.query<BookingRow>(
            `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
             VALUES ($1, $2, $3, $4, 'confirmed')
             RETURNING ${BOOKING_COLUMNS}`,
            [input.eventId, input.attendeeId, input.tickets, input.totalPrice],
        );

        const row = result.rows[0];
        if (row === undefined) throw new Error("Booking insert returned no row");
        return row;
    },

    /** The caller's own bookings, newest first, with the event they belong to. */
    findByAttendee: async (db: Queryable, attendeeId: number): Promise<BookingWithEventRow[]> => {
        const result = await db.query<BookingWithEventRow>(
            `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price,
                    b.status, b.created_at, b.updated_at,
                    e.title    AS event_title,
                    e.date     AS event_date,
                    e.location AS event_location
               FROM bookings b
               JOIN events e ON e.id = b.event_id
              WHERE b.attendee_id = $1
              ORDER BY b.created_at DESC, b.id DESC`,
            [attendeeId],
        );
        return result.rows;
    },

    
    findByIdWithEvent: async (
        db: Queryable,
        id: number,
        options: { forUpdate?: boolean } = {},
    ): Promise<BookingWithEventRow | null> => {
        const lock = options.forUpdate === true ? " FOR UPDATE OF b" : "";

        const result = await db.query<BookingWithEventRow>(
            `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price,
                    b.status, b.created_at, b.updated_at,
                    e.title    AS event_title,
                    e.date     AS event_date,
                    e.location AS event_location
               FROM bookings b
               JOIN events e ON e.id = b.event_id
              WHERE b.id = $1${lock}`,
            [id],
        );
        return result.rows[0] ?? null;
    },

    cancel: async (db: Queryable, id: number): Promise<BookingRow | null> => {
        const result = await db.query<BookingRow>(
            `UPDATE bookings
                SET status = 'cancelled', updated_at = NOW()
              WHERE id = $1
              RETURNING ${BOOKING_COLUMNS}`,
            [id],
        );
        return result.rows[0] ?? null;
    },
};