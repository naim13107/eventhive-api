import type { Request, Response, NextFunction } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendRespone";



const createEvent = async (req: Request , res: Response, next: NextFunction) => {
    try {
        const result = await eventService.createEvent(req.body, req.user!.id);

        return sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result
        });

    }catch(error){
        next(error);
    }
};

const getAllEvents = async (req: Request, res: Response , next: NextFunction) => {
    try {
        const result = await eventService.getAllEvents(req.query.search as string);

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result
        });

    }catch(error){
        next(error);
    }
};

const getSingleEvent = async (req: Request, res: Response,  next: NextFunction) => {
    try {
        const result = await eventService.getSingleEvent(Number(req.params.id));
        console.log("Event Result:", result); // Debugging line 
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result
        });

    }catch (error){
        next(error);
    }
};

const updateEvent = async ( req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.updateEvent(
            Number(req.params.id),
            req.body,
            req.user!.id
        );

        return sendResponse(res,{
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result
        });
    }catch(error){
        next(error);
    }
};


const deleteEvent = async ( req: Request, res: Response, next: NextFunction) => {
    try {
        await eventService.deleteEvent(
            Number(req.params.id),
            req.user!.id
        );

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null
        });

    }catch (error){
        next(error);
    }
};

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};