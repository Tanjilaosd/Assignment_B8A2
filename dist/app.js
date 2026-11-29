import cors from "cors";
import express, {} from "express";
import globalErrorHandler from "./middleware/globalErrorHandler";
const API_PREFIX = "/api/v1";
export const createApp = () => {
    const app = express();
    app.disable("x-powered-by");
    app.use(cors());
    app.use(express.json({ limit: "1mb" }));
    // app.use(`${API_PREFIX}/auth`, authRoutes);
    // app.use(`${API_PREFIX}/events`, eventRoutes);
    // app.use(`${API_PREFIX}/bookings`, bookingRoutes);
    app.use(globalErrorHandler);
    return app;
};
export const app = createApp();
//# sourceMappingURL=app.js.map