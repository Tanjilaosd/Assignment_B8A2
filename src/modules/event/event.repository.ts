import type { Queryable } from "../../config/db.js";
import type { CreateEventInput, EventRow, EventWithOrganizerRow } from "./event.types.js";


/** Column list shared by every `RETURNING` / `SELECT`, so DTO order is stable. */
const EVENT_COLUMNS = [
    "id",
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "available_seats",
    "price",
    "organizer_id",
    "created_at",
    "updated_at",
].join(", ");

/** Escapes LIKE metacharacters so a search for "100%" is a literal search. */
const escapeLikePattern = (value: string): string => value.replace(/([\\%_])/g, "\\$1");

/** Columns a PATCH may touch — a fixed allowlist, never client-provided SQL. */
const UPDATABLE_COLUMNS = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
    "available_seats",
] as const;

type UpdatableColumn = (typeof UPDATABLE_COLUMNS)[number];

export type EventUpdateSet = Partial<Record<UpdatableColumn, unknown>>;

export const eventRepository = {
    create: async (
        db: Queryable,
        input: CreateEventInput,
        organizerId: number,
    ): Promise<EventRow> => {
        const result = await db.query<EventRow>(
            `INSERT INTO events
                (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
             VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
             RETURNING ${EVENT_COLUMNS}`,
            [
                input.title,
                input.description,
                input.category,
                input.date,
                input.location,
                input.total_seats,
                input.price,
                organizerId,
            ],
        );

        const row = result.rows[0];
        if (row === undefined) throw new Error("Event insert returned no row");
        return row;
    },

    /** Newest first; optional case-insensitive search on title/description. */
    findAll: async (db: Queryable, search?: string): Promise<EventRow[]> => {
        if (search === undefined) {
            const result = await db.query<EventRow>(
                `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
            );
            return result.rows;
        }

        const pattern = `%${escapeLikePattern(search)}%`;
        const result = await db.query<EventRow>(
            `SELECT ${EVENT_COLUMNS}
               FROM events
              WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
              ORDER BY created_at DESC, id DESC`,
            [pattern],
        );
        return result.rows;
    },

    findById: async (db: Queryable, id: number): Promise<EventRow | null> => {
        const result = await db.query<EventRow>(
            `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 LIMIT 1`,
            [id],
        );
        return result.rows[0] ?? null;
    },

    /** Event plus the organizer's public profile (single JOIN). */
    findByIdWithOrganizer: async (
        db: Queryable,
        id: number,
    ): Promise<EventWithOrganizerRow | null> => {
        const result = await db.query<EventWithOrganizerRow>(
            `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
                    e.total_seats, e.available_seats, e.price, e.organizer_id,
                    e.created_at, e.updated_at,
                    u.name AS organizer_name, u.email AS organizer_email
               FROM events e
               JOIN users u ON u.id = e.organizer_id
              WHERE e.id = $1
              LIMIT 1`,
            [id],
        );
        return result.rows[0] ?? null;
    },

    /** Row-locks the event for the duration of a transaction. */
    findByIdForUpdate: async (db: Queryable, id: number): Promise<EventRow | null> => {
        const result = await db.query<EventRow>(
            `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
            [id],
        );
        return result.rows[0] ?? null;
    },

    /** Total seats already sold (confirmed bookings only). */
    countSoldSeats: async (db: Queryable, eventId: number): Promise<number> => {
        const result = await db.query<{ sold: number }>(
            `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
               FROM bookings
              WHERE event_id = $1 AND status = 'confirmed'`,
            [eventId],
        );
        return result.rows[0]?.sold ?? 0;
    },

    /** Builds `SET` clauses dynamically from the provided keys only. */
    update: async (
        db: Queryable,
        id: number,
        changes: EventUpdateSet,
    ): Promise<EventRow | null> => {
        const assignments: string[] = [];
        const values: unknown[] = [];

        for (const column of UPDATABLE_COLUMNS) {
            const value = changes[column];
            if (value === undefined) continue;

            values.push(value);
            assignments.push(`${column} = $${values.length}`);
        }

        if (assignments.length === 0) {
            return null;
        }

        values.push(id);

        const result = await db.query<EventRow>(
            `UPDATE events
                SET ${assignments.join(", ")}, updated_at = NOW()
              WHERE id = $${values.length}
              RETURNING ${EVENT_COLUMNS}`,
            values,
        );

        return result.rows[0] ?? null;
    },

    deleteById: async (db: Queryable, id: number): Promise<boolean> => {
        const result = await db.query("DELETE FROM events WHERE id = $1", [id]);
        return (result.rowCount ?? 0) > 0;
    },

   
    setAvailableSeats: async (db: Queryable, id: number, seats: number): Promise<void> => {
        await db.query(
            `UPDATE events SET available_seats = $2, updated_at = NOW() WHERE id = $1`,
            [id, seats],
        );
    },

    /** Releases seats on cancellation, never exceeding `total_seats`. */
    addAvailableSeats: async (db: Queryable, id: number, tickets: number): Promise<void> => {
        await db.query(
            `UPDATE events
                SET available_seats = LEAST(total_seats, available_seats + $2),
                    updated_at = NOW()
              WHERE id = $1`,
            [id, tickets],
        );
    },
};