import type { Pool } from "pg";
import type { UserRow } from "./auth.types.js";

/**
 * Finds a user by email (case-insensitive).
 * Returns `null` when no matching row exists.
 */
export async function findUserByEmail(
    db: Pool,
    email: string,
): Promise<UserRow | null> {
    const result = await db.query<UserRow>(
        "SELECT * FROM users WHERE lower(email) = lower($1)",
        [email],
    );

    return result.rows[0] ?? null;
}
