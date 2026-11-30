import { pool, withTransaction } from "../../config/db.js";
import { BadRequestError, ConflictError, ForbiddenError, InternalServerError, NotFoundError } from "../../utils/AppError.js";
import { formatMoney } from "../../utils/money.js";


import type { AuthUser } from "../auth/auth.types.js";
import { eventRepository } from "../event/event.repository.js";
import { toBookingHistoryResponse, toBookingResponse } from "./booking.mapper.js";
import { bookingRepository } from "./booking.repository.js";
import type {
    BookingHistoryResponse,
    BookingResponse,
    CreateBookingInput,
} from "./booking.types.js";

/** The event has started (or finished); booking and cancellation are closed. */
const hasEventStarted = (eventDate: Date): boolean => eventDate.getTime() <= Date.now();

export const bookingService = {
    /**
     * Reserves seats atomically.
     *
     * The event row is locked (`FOR UPDATE`) so two concurrent bookings can
     * never oversell the remaining seats: the seat count, the booking insert and
     * the inventory update all commit or roll back together.
     */
    create: async (input: CreateBookingInput, actor: AuthUser): Promise<BookingResponse> => {
        const booking = await withTransaction(async (client) => {
            const event = await eventRepository.findByIdForUpdate(client, input.event_id);

            if (event === null) {
                throw new NotFoundError("Event not found");
            }

            if (event.organizer_id === actor.id) {
                throw new ForbiddenError("Organizers cannot book tickets for their own events");
            }

            if (hasEventStarted(event.date)) {
                throw new BadRequestError("Cannot book tickets for an event that has already passed");
            }

            if (event.available_seats < input.tickets_booked) {
                throw new BadRequestError("Insufficient available seats for this event");
            }

            const availableSeats = event.available_seats - input.tickets_booked;
            const totalPrice = formatMoney(Number(event.price) * input.tickets_booked);

            await eventRepository.setAvailableSeats(client, event.id, availableSeats);

            return bookingRepository.create(client, {
                eventId: event.id,
                attendeeId: actor.id,
                tickets: input.tickets_booked,
                totalPrice,
            });
        });

        if (booking === null) {
            throw new InternalServerError("Booking creation failed");
        }

        return toBookingResponse(booking);
    },

    listForUser: async (attendeeId: number): Promise<BookingHistoryResponse[]> => {
        const rows = await bookingRepository.findByAttendee(pool, attendeeId);
        return rows.map(toBookingHistoryResponse);
    },

    /**
     * Cancels a booking and releases its seats.
     *
     * `404` if missing, `403` if it belongs to someone else, `409` if already
     * cancelled, `400` once the event has started.
     */
    cancel: async (id: number, actor: AuthUser): Promise<BookingResponse> => {
        const cancelled = await withTransaction(async (client) => {
            const booking = await bookingRepository.findByIdWithEvent(client, id, {
                forUpdate: true,
            });

            if (booking === null) {
                throw new NotFoundError("Booking not found");
            }

            if (booking.attendee_id !== actor.id) {
                throw new ForbiddenError("You are not allowed to cancel this booking");
            }

            if (booking.status === "cancelled") {
                throw new ConflictError("Booking is already cancelled");
            }

            if (hasEventStarted(booking.event_date)) {
                throw new BadRequestError(
                    "Cannot cancel a booking after the event has started",
                );
            }

            const updated = await bookingRepository.cancel(client, id);
            if (updated === null) {
                throw new InternalServerError("Booking cancellation returned no row");
            }

            await eventRepository.addAvailableSeats(client, booking.event_id, booking.tickets_booked);

            return updated;
        });

        return toBookingResponse(cancelled);
    },
};