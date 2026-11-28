/** Minimal structured logger — no dependency, one colorized line per event. */

type LogLevel = "debug" | "info" | "warn" | "error";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";

/** ANSI color per level. */
const COLORS: Record<LogLevel, string> = {
    debug: "\x1b[90m", // gray
    info: "\x1b[36m", // cyan
    warn: "\x1b[33m", // yellow
    error: "\x1b[31m", // red
};

/**
 * Color only when writing to a real terminal.
 * `NO_COLOR` always wins; `FORCE_COLOR` can turn it back on (e.g. in CI).
 */
const useColor = (): boolean => {
    if (process.env.NO_COLOR !== undefined) return false;
    if (process.env.FORCE_COLOR !== undefined) return process.env.FORCE_COLOR !== "0";
    return process.stdout.isTTY === true;
};

const replacer = (_key: string, value: unknown): unknown =>
    value instanceof Error
        ? { name: value.name, message: value.message, stack: value.stack }
        : value;

const write = (level: LogLevel, message: string, meta?: unknown): void => {
    const time = new Date().toISOString();

    const line = useColor()
        ? `${DIM}${time}${RESET} ${COLORS[level]}${BOLD}${level.toUpperCase().padEnd(5)}${RESET} ${COLORS[level]}${message}${RESET}${
              meta === undefined ? "" : ` ${DIM}${JSON.stringify(meta, replacer)}${RESET}`
          }`
        : JSON.stringify(
              { level, time, message, ...(meta === undefined ? {} : { meta }) },
              replacer,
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
