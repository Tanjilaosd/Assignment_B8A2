import type { Response } from "express";

type TResponse<T = unknown> = {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
    error?: unknown;
};

const sendResponse = <T>(res: Response, data: TResponse<T>): Response => {
    return res.status(data.statusCode).json({
        success: data.success,
        message: data.message,
        data: data.data,
        error: data.error,
    });
};

/** `200 OK` success envelope. */
export const sendSuccess = <T>(
    res: Response,
    message: string,
    data?: T,
    statusCode = 200,
): Response =>
    sendResponse(res, {
        statusCode,
        success: true,
        message,
        ...(data === undefined ? {} : { data }),
    });

/** `201 Created` success envelope. */
export const sendCreated = <T>(
    res: Response,
    message: string,
    data: T,
): Response =>
    sendResponse(res, {
        statusCode: 201,
        success: true,
        message,
        data,
    });

export default sendResponse;
