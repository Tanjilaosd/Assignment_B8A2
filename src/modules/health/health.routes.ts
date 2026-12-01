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
