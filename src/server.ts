import { createServer, type Server } from "node:http";
import { app } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env, EnvironmentValidationError } from "./config/env.js";
import { logger } from "./utils/logger.js";

/** How long in-flight requests get to finish before the process exits. */
const SHUTDOWN_TIMEOUT_MS = 10_000;

let server: Server | null = null;

const start = async (): Promise<void> => {
    await connectDb();

    server = createServer(app);
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    server.requestTimeout = 30_000;

    await new Promise<void>((resolve, reject) => {
        server?.once("error", reject);
        server?.listen(env.PORT, () => {
            server?.off("error", reject);
            resolve();
        });
    });

    logger.info("EventHive API is listening", {
        port: env.PORT,
        environment: env.NODE_ENV,
        base_url: `http://localhost:${env.PORT}/api/v1`,
    });
};

const shutdown = async (signal: string, exitCode = 0): Promise<void> => {
    logger.info("Shutting down", { signal });

    const forceExit = setTimeout(() => {
        logger.error("Graceful shutdown timed out; forcing exit");
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    try {
        await new Promise<void>((resolve) => {
            if (server === null) {
                resolve();
                return;
            }
            server.close(() => resolve());
        });

        await disconnectDb();
        clearTimeout(forceExit);
        process.exit(exitCode);
    } catch (error) {
        logger.error("Error during shutdown", { error });
        process.exit(1);
    }
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

process.on("unhandledRejection", (reason: unknown) => {
    logger.error("Unhandled promise rejection", { error: reason });
});

process.on("uncaughtException", (error: unknown) => {
    logger.error("Uncaught exception — shutting down", { error });
    void shutdown("uncaughtException", 1);
});

try {
    await start();
} catch (error) {
    if (error instanceof EnvironmentValidationError) {
        logger.error("Invalid configuration", { issues: error.issues });
    } else {
        logger.error("Failed to start the server", { error });
    }
    process.exit(1);
}