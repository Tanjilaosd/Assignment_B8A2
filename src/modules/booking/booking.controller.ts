import type { Request, Response } from "express";
import { getAuthUser } from "../../middleware/auth.middleware.js";
import { sendCreated, sendSuccess } from "../../utils/sendResponse.js";
import { parseIdParam } from "../../utils/id.util.js";
import { bookingService } from "./booking.service.js";
import type { CreateBookingPayload } from "./booking.validation.js";

/** HTTP layer for `/api/v1/bookings`. */
export const bookingController = {
    create: async (req: Request, res: Response): Promise<Response> => {
        const actor = getAuthUser(req);
        const booking = await bookingService.create(req.body as CreateBookingPayload, actor);
        return sendCreated(res, "Tickets booked successfully", booking);
    },

    list: async (req: Request, res: Response): Promise<Response> => {
        const actor = getAuthUser(req);
        const bookings = await bookingService.listForUser(actor.id);
        return sendSuccess(res, "Bookings retrieved successfully", bookings);
    },

    cancel: async (req: Request, res: Response): Promise<Response> => {
        const actor = getAuthUser(req);
        const id = parseIdParam(req.params.id, "booking");
        const booking = await bookingService.cancel(id, actor);
        return sendSuccess(res, "Booking cancelled successfully", booking);
    },
};