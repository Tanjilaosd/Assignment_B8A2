import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db.js";
import { config } from "../../config/env.js";
import { ConflictError, UnauthorizedError } from "../../utils/AppError.js";
import { authRepository } from "./auth.repository.js";
import type { LoginUser, PublicUser, UserRow } from "./auth.types.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";

/**
 * A hash of a value nobody can log in with, used to keep the login code path's
 * timing identical whether or not the e-mail exists (no user enumeration).
 */
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("eventhive-dummy-password", config.BCRYPT_SALT_ROUNDS);

const isUniqueViolation = (error: unknown, constraint?: string): boolean => {
    if (typeof error !== "object" || error === null) return false;
    const { code, constraint: violated } = error as { code?: unknown; constraint?: unknown };
    return code === "23505" && (constraint === undefined || violated === constraint);
};

/** Strips the password hash before anything leaves the service layer. */
const toPublicUser = (row: UserRow): PublicUser => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
});

const toLoginUser = (row: UserRow): LoginUser => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
});

/** Signs a JWT with the documented payload: `{ id, role }`. */
const signToken = (user: UserRow): string =>
    jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, {
        expiresIn: config.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
    });

export const authService = {
    /** Creates an account. `409` when the e-mail is already registered. */
    signup: async (input: SignupInput): Promise<PublicUser> => {
        const existing = await authRepository.findUserByEmail(pool, input.email);
        if (existing !== null) {
            throw new ConflictError("Email is already registered");
        }

        const passwordHash = await bcrypt.hash(input.password, config.BCRYPT_SALT_ROUNDS);

        try {
            const user = await authRepository.createUser(pool, {
                name: input.name,
                email: input.email,
                password: passwordHash,
                role: input.role,
            });

            return toPublicUser(user);
        } catch (error) {
            // The pre-check above can lose a race; the unique index is the source
            // of truth and still produces a clean 409.
            if (isUniqueViolation(error)) {
                throw new ConflictError("Email is already registered", { cause: error });
            }
            throw error;
        }
    },

    
    login: async (input: LoginInput): Promise<{ token: string; user: LoginUser }> => {
        const user = await authRepository.findUserByEmail(pool, input.email);
        const passwordMatches = await bcrypt.compare(
            input.password,
            user?.password ?? DUMMY_PASSWORD_HASH,
        );

        if (user === null || !passwordMatches) {
            throw new UnauthorizedError("Invalid email or password");
        }

        return { token: signToken(user), user: toLoginUser(user) };
    },
};