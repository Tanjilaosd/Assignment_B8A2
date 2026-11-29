import { Pool, type PoolClient } from "pg";
export declare const pool: Pool;
export declare const withTransaction: <T>(callback: (client: PoolClient) => Promise<T>) => Promise<T>;
/**
 * Applies `sql/001_init.sql`. The file is idempotent, so this is safe to run
 * on every boot and also backs `npm run db:init`.
 */
export declare const ensureSchema: () => Promise<void>;
export declare const connectDb: () => Promise<void>;
/** Closes the pool; used on shutdown. */
export declare const disconnectDb: () => Promise<void>;
//# sourceMappingURL=db.d.ts.map