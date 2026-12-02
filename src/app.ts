import cors from "cors";
import express, { type Express } from "express";

import errorMiddleware from "./middleware/error.middleware.js";
import { notFoundHandler } from "./middleware/not-found.middleware.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { eventRoutes } from "./modules/event/event.routes.js";
import { bookingRoutes } from "./modules/booking/booking.routes.js";
import { healthRoutes, apiIndexRoutes } from "./modules/health/health.routes.js";


const API_PREFIX = "/api/v1";


export const createApp = (): Express => {
    const app = express();

    app.disable("x-powered-by");

    app.use(cors());
    app.use(express.json({ limit: "1mb" }));

    app.use("/", healthRoutes);
    app.use(API_PREFIX, apiIndexRoutes);

    app.use(`${API_PREFIX}/auth`, authRoutes);
    app.use(`${API_PREFIX}/events`, eventRoutes);
    app.use(`${API_PREFIX}/bookings`, bookingRoutes);

    app.use(notFoundHandler);

    app.use(errorMiddleware);

    return app;
};

export const app: Express = createApp();
