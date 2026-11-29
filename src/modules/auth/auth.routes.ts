import { Router } from "express";

import { validateBody } from "../../middleware/validate.middleware.js";
import { authController } from "./auth.controller.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

export const authRoutes: Router = Router();

authRoutes.post("/signup", validateBody(signupSchema),authController.signup);
authRoutes.post("/login", validateBody(loginSchema), authController.login);