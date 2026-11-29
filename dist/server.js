import { createServer } from "node:http";
import { app } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { config } from "./config/env.js";
import { logger } from "./utils/logger.js";
/** How long in-flight requests get to finish before the process exits. */
const SHUTDOWN_TIMEOUT_MS = 10_000;
let server = null;
const start = async () => {
    await connectDb();
    server = createServer(app);
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    server.requestTimeout = 30_000;
    await new Promise((resolve, reject) => {
        server?.once("error", reject);
        server?.listen(config.PORT, () => {
            server?.off("error", reject);
            resolve();
        });
    });
    logger.info("EventHive API is listening", {
        port: config.PORT,
        environment: config.NODE_ENV,
        base_url: `http://localhost:${config.PORT}/api/v1`,
    });
};
const shutdown = async (signal, exitCode = 0) => {
    logger.info("Shutting down", { signal });
    const forceExit = setTimeout(() => {
        logger.error("Graceful shutdown timed out; forcing exit");
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();
    try {
        await new Promise((resolve) => {
            if (server === null) {
                resolve();
                return;
            }
            server.close(() => resolve());
        });
        await disconnectDb();
        clearTimeout(forceExit);
        process.exit(exitCode);
    }
    catch (error) {
        logger.error("Error during shutdown", { error });
        process.exit(1);
    }
};
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection", { error: reason });
});
process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception — shutting down", { error });
    void shutdown("uncaughtException", 1);
});
try {
    await start();
}
catch (error) {
    logger.error("Failed to start the server", { error });
    process.exit(1);
}
//# sourceMappingURL=server.js.map