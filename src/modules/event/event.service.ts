import { pool, withTransaction } from "../../config/db.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/app.error.js";
import type { AuthUser } from "../auth/auth.types.js";
import { toEventDetailResponse, toEventResponse } from "./event.mapper.js";
import { eventRepository, type EventUpdateSet } from "./event.repository.js";
import type { EventDetailResponse, EventResponse } from "./event.types.js";
import type { CreateEventPayload, UpdateEventPayload } from "./event.validation.js";

/** Route ids must be positive integers; anything else is a client error. */
const parseEventId = (raw: unknown): number => {
    if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) {
        throw new BadRequestError("Invalid event id");
    }

    const id = Number(raw.trim());

    if (!Number.isInteger(id) || id <= 0) {
        throw new BadRequestError("Invalid event id");
    }

    return id;
};

/** Loads the event first so a missing id is a 404 before any permission check. */
const assertOwnership = (organizerId: number, user: AuthUser): void => {
    if (user.role !== "organizer" || organizerId !== user.id) {
        throw new ForbiddenError("You can only modify your own events");
    }
};

export const eventService = {
    list: async (search?: string): Promise<EventResponse[]> => {
        const rows = await eventRepository.findAll(pool, search);
        return rows.map(toEventResponse);
    },

    getById: async (rawId: unknown): Promise<EventDetailResponse> => {
        const id = parseEventId(rawId);
        const row = await eventRepository.findByIdWithOrganizer(pool, id);

        if (row === null) {
            throw new NotFoundError("Event not found");
        }

        return toEventDetailResponse(row);
    },

    create: async (input: CreateEventPayload, organizerId: number): Promise<EventResponse> => {
        const row = await eventRepository.create(pool, input, organizerId);
        return toEventResponse(row);
    },

    update: async (
        rawId: unknown,
        input: UpdateEventPayload,
        user: AuthUser,
    ): Promise<EventResponse> => {
        const id = parseEventId(rawId);

        return withTransaction(async (client) => {
            const existing = await eventRepository.findByIdForUpdate(client, id);

            if (existing === null) {
                throw new NotFoundError("Event not found");
            }

            assertOwnership(existing.organizer_id, user);

            const changes: EventUpdateSet = { ...input };

            // Resizing the event keeps available seats consistent with tickets
            // already sold, and refuses a total below that sold count.
            if (input.total_seats !== undefined) {
                const sold = await eventRepository.countSoldSeats(client, id);

                if (input.total_seats < sold) {
                    throw new BadRequestError(
                        `Total seats cannot be less than the ${sold} tickets already sold`,
                    );
                }

                changes.available_seats = input.total_seats - sold;
            }

            const updated = await eventRepository.update(client, id, changes);

            if (updated === null) {
                throw new Error("Event update returned no row");
            }

            return toEventResponse(updated);
        });
    },

    remove: async (rawId: unknown, user: AuthUser): Promise<void> => {
        const id = parseEventId(rawId);

        await withTransaction(async (client) => {
            const existing = await eventRepository.findByIdForUpdate(client, id);

            if (existing === null) {
                throw new NotFoundError("Event not found");
            }

            assertOwnership(existing.organizer_id, user);

            const sold = await eventRepository.countSoldSeats(client, id);

            if (sold > 0) {
                throw new BadRequestError(
                    "Cannot delete an event that has confirmed bookings",
                );
            }

            await eventRepository.deleteById(client, id);
        });
    },
};
