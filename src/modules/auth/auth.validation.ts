import { z } from "zod";

/** `POST /auth/signup` body. */
export const signupSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Name is required")
        .max(100, "Name must be at most 100 characters"),
    email: z
        .string()
        .trim()
        .toLowerCase()
        .email("A valid email is required")
        .max(255, "Email must be at most 255 characters"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must be at most 128 characters"),
    role: z.enum(["attendee", "organizer"]).default("attendee"),
});

/** `POST /auth/login` body. */
export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .toLowerCase()
        .email("A valid email is required"),
    password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
