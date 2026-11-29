import type { Queryable } from "../../config/db.js";
import type { UserRole, UserRow } from "./auth.types.js";

const USER_COLUMNS = "id, name, email, password, role, created_at, updated_at";


export const authRepository = {
    
    findUserByEmail: async (db: Queryable, email: string): Promise<UserRow | null> => {
        const result = await db.query<UserRow>(
            `SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = lower($1) LIMIT 1`,
            [email],
        );
        return result.rows[0] ?? null;
    },

    findUserById: async (db: Queryable, id: number): Promise<UserRow | null> => {
        const result = await db.query<UserRow>(
            `SELECT ${USER_COLUMNS} FROM users WHERE id = $1 LIMIT 1`,
            [id],
        );
        return result.rows[0] ?? null;
    },

    createUser: async (
        db: Queryable,
        input: { name: string; email: string; password: string; role: UserRole },
    ): Promise<UserRow> => {
        const result = await db.query<UserRow>(
            `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING ${USER_COLUMNS}`,
            [input.name, input.email, input.password, input.role],
        );

        const row = result.rows[0];
        if (row === undefined) {
            throw new Error("User insert returned no row");
        }
        return row;
    },
};