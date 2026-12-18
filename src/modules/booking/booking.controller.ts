import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendRespone";


const bookTicket= async ( req: Request, res: Response, next: NextFunction)=> {
    try {
        const result = await bookingService.bookTicket(
            req.body,
            req.user!.id
        );

        return sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: result
        });

    }catch (error){
        next(error);
    }
};

const getUserBooking = async ( req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.getUserBooking(
            req.user!.id
        );
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        });

    }catch (error){
        next(error);
    }
};

const cancelBooking = async ( req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.cancelBooking(
            Number(req.params.id),
            req.user!.id
        );

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: result
        });

    }catch (error){
        next(error);
    }
};

export const bookingController = {
    bookTicket,
    getUserBooking,
    cancelBooking
};