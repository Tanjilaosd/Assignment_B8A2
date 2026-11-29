import { readFile } from "node:fs/promises";
import path from "node:path";

import { disconnectDb, pool } from "../src/config/db.js";
import { logger } from "../src/utils/logger.js";

const schemaPath = path.join(process.cwd(), "sql", "001_init.sql");

const main = async (): Promise<void> => {
    const sql = await readFile(schemaPath, "utf8");
    await pool.query(sql);
    logger.info("Database schema is up to date", { file: schemaPath });
};

try {
    await main();
} catch (error) {
    logger.error("Failed to initialise the database", { error });
    process.exitCode = 1;
} finally {
    await disconnectDb();
}
