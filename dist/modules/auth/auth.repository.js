/**
 * Finds a user by email (case-insensitive).
 * Returns `null` when no matching row exists.
 */
export async function findUserByEmail(db, email) {
    const result = await db.query("SELECT * FROM users WHERE lower(email) = lower($1)", [email]);
    return result.rows[0] ?? null;
}
//# sourceMappingURL=auth.repository.js.map