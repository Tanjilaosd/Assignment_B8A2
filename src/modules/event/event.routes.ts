import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth.middleware.js";
import { validateBody, validateQuery } from "../../middleware/validate.middleware.js";
import { asyncHandler } from "../../utils/async.handler.js";
import { eventController } from "./event.controller.js";
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from "./event.validation.js";

export const eventRoutes: Router = Router();

// Public reads.
eventRoutes.get("/", validateQuery(listEventsQuerySchema), asyncHandler(eventController.list));
eventRoutes.get("/:id", asyncHandler(eventController.getById));

// Creating requires the organizer role; update/delete verify ownership in the
// service so that a missing event still yields 404 (checked before 403).
eventRoutes.post(
    "/",
    authenticate,
    requireRole("organizer"),
    validateBody(createEventSchema),
    asyncHandler(eventController.create),
);

eventRoutes.patch(
    "/:id",
    authenticate,
    validateBody(updateEventSchema),
    asyncHandler(eventController.update),
);

eventRoutes.delete("/:id", authenticate, asyncHandler(eventController.remove));