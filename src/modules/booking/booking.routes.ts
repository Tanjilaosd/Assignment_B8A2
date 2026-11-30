import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { asyncHandler } from "../../utils/async.handler.js";
import { bookingController } from "./booking.controller.js";
import { createBookingSchema } from "./booking.validation.js";

export const bookingRoutes: Router = Router();

// Every booking endpoint requires a valid token.
bookingRoutes.use(authenticate);

bookingRoutes.post("/", validateBody(createBookingSchema), asyncHandler(bookingController.create));
bookingRoutes.get("/", asyncHandler(bookingController.list));
bookingRoutes.patch("/:id/cancel", asyncHandler(bookingController.cancel));