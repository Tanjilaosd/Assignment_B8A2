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

