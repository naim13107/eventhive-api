
import type { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendRespone";

const signup = async ( req: Request , res: Response , next: NextFunction) => {
    try {
        const result = await authService.signUpIntoDB(req.body);

       return sendResponse(res , {
            statusCode : 201 ,
            success: true,
            message: "User registered successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

const login = async (req: Request , res: Response , next: NextFunction ) => {
    try {
        const result = await authService.loginFromDB(req.body);

       sendResponse(res,{
            statusCode:200,
            success: true,
            message: "Login successful",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const authController = {
    signup,
    login
};
