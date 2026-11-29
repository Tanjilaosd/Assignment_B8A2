import type { Request, Response } from "express";

import sendResponse from "../../utils/sendResponse.js";
import { authService } from "./auth.services.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";

export const authController = {
    signup: async (req: Request, res: Response): Promise<void> => {
        const user = await authService.signup(req.body as SignupInput);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User registered successfully",
            data: user,
        });
    },

    login: async (req: Request, res: Response): Promise<void> => {
        const result = await authService.login(req.body as LoginInput);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Login successful",
            data: result,
        });
    },
};
