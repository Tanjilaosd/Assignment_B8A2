import type {
    BookingHistoryResponse,
    BookingResponse,
    BookingRow,
    BookingWithEventRow,
} from "./booking.types.js";

const toIso = (value: Date): string => value.toISOString();

/** Full booking DTO used by create and cancel. */
export const toBookingResponse = (row: BookingRow): BookingResponse => ({
    id: row.id,
    event_id: row.event_id,
    attendee_id: row.attendee_id,
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
});

/** Booking history DTO — nests the event details. */
export const toBookingHistoryResponse = (row: BookingWithEventRow): BookingHistoryResponse => ({
    id: row.id,
    event: {
        id: row.event_id,
        title: row.event_title,
        date: toIso(row.event_date),
        location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: toIso(row.created_at),
});