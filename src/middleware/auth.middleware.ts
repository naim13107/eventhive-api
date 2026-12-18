import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { Role } from "../types";
import config from "../config/env";
import AppError from "../utils/AppError";

const auth = (...roles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const header = req.headers.authorization;

            if (!header) {
                throw new AppError(401,"Unauthorized access");
            }

            const token = header.startsWith("Bearer ")
                ? header.slice(7).trim()
                : header.trim();

            if (!token) {
                throw new AppError(401,"Unauthorized access");
            }

            const decoded = jwt.verify(
                token,
                config.JWT_SECRET
            ) as JwtPayload;

            if (
                typeof decoded === "string" ||
                typeof decoded.id !== "number" ||
                !["attendee", "organizer"].includes(decoded.role)
            ) {
                throw new AppError(401,"Unauthorized access");
            }

            if (roles.length > 0 && !roles.includes(decoded.role as Role)) {
                throw new AppError(403,"Unauthorized access");
            }

            req.user = {
                id: decoded.id,
                role: decoded.role as Role
            };

            next();

        } catch (error) {
            if (error instanceof AppError) {
                return next(error);
            }

            return next(new AppError( 401 ,"Unauthorized access"));
        }
    };
};

export default auth;