/** Minimal structured logger — no dependency, one line per event. */

type LogLevel = "debug" | "info" | "warn" | "error";

const write = (level: LogLevel, message: string, meta?: unknown): void => {
    const entry = {
        level,
        time: new Date().toISOString(),
        message,
        ...(meta === undefined ? {} : { meta }),
    };

    const line = JSON.stringify(entry, (_key, value: unknown) =>
        value instanceof Error ? { name: value.name, message: value.message, stack: value.stack } : value,
    );

    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
};

export const logger = {
    debug: (message: string, meta?: unknown): void => write("debug", message, meta),
    info: (message: string, meta?: unknown): void => write("info", message, meta),
    warn: (message: string, meta?: unknown): void => write("warn", message, meta),
    error: (message: string, meta?: unknown): void => write("error", message, meta),
}; 