import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/AppError";

const errorMiddleware = (
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    console.log("Error:", error);

    const statusCode = error instanceof AppError
        ? error.statusCode
        : 500;

    const message = error.message || "Internal Server Error";

    res.status(statusCode).json({
        success: false,
        message,
        ...(error instanceof AppError && error.errors
            ? { errors: error.errors }
            : {})
    });
};

export default errorMiddleware;