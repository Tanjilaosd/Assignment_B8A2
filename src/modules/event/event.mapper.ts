import type {
    EventDetailResponse,
    EventResponse,
    EventRow,
    EventWithOrganizerRow,
} from "./event.types.js";

const toIso = (value: Date): string => value.toISOString();

/**
 * Explicit row -> DTO mapping.
 *
 * Doing this by hand (instead of returning the raw row) guarantees a stable key
 * order, an ISO-8601 timestamp and a `NUMERIC` price rendered as a string.
 */
const toEventBase = (row: EventRow): Omit<EventResponse, "created_at" | "updated_at"> => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: toIso(row.date),
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
});

export const toEventResponse = (row: EventRow): EventResponse => ({
    ...toEventBase(row),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
});

export const toEventDetailResponse = (row: EventWithOrganizerRow): EventDetailResponse => ({
    ...toEventBase(row),
    organizer: {
        id: row.organizer_id,
        name: row.organizer_name,
        email: row.organizer_email,
    },
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
});