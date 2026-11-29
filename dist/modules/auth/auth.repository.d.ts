import type { Pool } from "pg";
import type { UserRow } from "./auth.types.js";
/**
 * Finds a user by email (case-insensitive).
 * Returns `null` when no matching row exists.
 */
export declare function findUserByEmail(db: Pool, email: string): Promise<UserRow | null>;
//# sourceMappingURL=auth.repository.d.ts.map