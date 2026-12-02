import { Router } from "express";

import { sendSuccess } from "../../utils/sendResponse.js";

export const healthRoutes: Router = Router();

healthRoutes.get("/", (_req, res) => {
    sendSuccess(res, "EventHive API is healthy", {
        status: "ok",
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

export const apiIndexRoutes: Router = Router();

apiIndexRoutes.get("/", (_req, res) => {
    sendSuccess(res, "EventHive API v1", {
        version: "v1",
        health: "GET /",
        endpoints: {
            auth: ["POST /api/v1/auth/signup", "POST /api/v1/auth/login"],
            events: [
                "POST /api/v1/events",
                "GET /api/v1/events?search=",
                "GET /api/v1/events/:id",
                "PATCH /api/v1/events/:id",
                "DELETE /api/v1/events/:id",
            ],
            bookings: [
                "POST /api/v1/bookings",
                "GET /api/v1/bookings",
                "PATCH /api/v1/bookings/:id/cancel",
            ],
        },
        documentation: "See README.md for the full API reference",
    });
});
