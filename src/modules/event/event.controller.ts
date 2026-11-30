import type { Request, Response } from "express";

import { getAuthUser } from "../../middleware/auth.middleware.js";
import sendResponse from "../../utils/sendResponse.js";
import { eventService } from "./event.service.js";
import type {
    CreateEventPayload,
    ListEventsQuery,
    UpdateEventPayload,
} from "./event.validation.js";

export const eventController = {
    list: async (req: Request, res: Response): Promise<void> => {
        const { search } = req.query as ListEventsQuery;
        const events = await eventService.list(search);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: events,
        });
    },

    getById: async (req: Request, res: Response): Promise<void> => {
        const event = await eventService.getById(req.params.id);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: event,
        });
    },

    create: async (req: Request, res: Response): Promise<void> => {
        const user = getAuthUser(req);
        const event = await eventService.create(req.body as CreateEventPayload, user.id);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: event,
        });
    },

    update: async (req: Request, res: Response): Promise<void> => {
        const user = getAuthUser(req);
        const event = await eventService.update(
            req.params.id,
            req.body as UpdateEventPayload,
            user,
        );

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: event,
        });
    },

    remove: async (req: Request, res: Response): Promise<void> => {
        const user = getAuthUser(req);
        await eventService.remove(req.params.id, user);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    },
};
