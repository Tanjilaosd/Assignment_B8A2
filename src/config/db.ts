
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { config } from "./env.js";

import { logger } from "../utils/logger.js";


/** Canonical, idempotent schema file, re-applied on every boot. */
const SCHEMA_PATH = path.join(process.cwd(), "sql", "001_init.sql");


// 1. Create Database Connection Pool
export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});


export type Queryable = Pick<Pool, "query">;

// 2. Database Transaction
export const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


export const ensureSchema = async (): Promise<void> => {
    const sql = await readFile(SCHEMA_PATH, "utf8");
    await pool.query(sql);
};

export const connectDb = async (): Promise<void> => {
    const client = await pool.connect();
    try {
        await client.query("SELECT 1");
    } finally {
        client.release();
    }

    await ensureSchema();
    logger.info("PostgreSQL connection established", { database: pool.options.database });
};

/** Closes the pool; used on shutdown. */
export const disconnectDb = async (): Promise<void> => {
    await pool.end();
    logger.info("PostgreSQL pool closed");
};
