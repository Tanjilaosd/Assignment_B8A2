import cors from "cors";
import express, { type Express } from "express";

import globalErrorHandler from "./middleware/globalErrorHandler.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { eventRoutes } from "./modules/event/event.routes.js";
import { bookingRoutes } from "./modules/booking/booking.routes.js";


const API_PREFIX = "/api/v1";


export const createApp = (): Express => {
    const app = express();

    app.disable("x-powered-by");

    app.use(cors());
    app.use(express.json({ limit: "1mb" }));

    app.use(`${API_PREFIX}/auth`, authRoutes);
    app.use(`${API_PREFIX}/events`, eventRoutes);
    app.use(`${API_PREFIX}/bookings`, bookingRoutes);

    app.use((_req, res) => {
        res.status(404).json({ success: false, message: "Route not found" });
    });

    app.use(globalErrorHandler);

    return app;
};

export const app: Express = createApp();
