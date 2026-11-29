import type { Response } from "express";
type TResponse<T = unknown> = {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
    error?: any;
};
declare const sendResponse: <T>(res: Response, data: TResponse<T>) => void;
export default sendResponse;
//# sourceMappingURL=sendResponse.d.ts.map