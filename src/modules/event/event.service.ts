import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IEvent, IUpdateEvent } from "./event.interface";

const createEvent = async (payload: IEvent, organizerId: number) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price
    } = payload;

    if (!title || !description || !category || !date || !location ||
        total_seats === undefined || price === undefined) {
        throw new AppError( 400 , "All fields are required");
    }

    if (!Number.isInteger(total_seats) || total_seats <= 0) {
        throw new AppError( 400 , "Total seats must be greater than 0");
    }

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        throw new AppError( 400 , "Price must be 0 or greater");
    }

    if (isNaN(new Date(date).getTime())) {
        throw new AppError( 400 , "Invalid event date");
    }

    const result = await pool.query(
        `INSERT INTO events
        (title, description, category, date, location,
         total_seats, available_seats, price, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
         RETURNING *`,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizerId
        ]
    );

    return result.rows[0];
};

const getAllEvents = async (search?: string) => {
    let result;

    if (search) {
        result = await pool.query(
            `SELECT * FROM events
             WHERE title ILIKE $1 OR description ILIKE $1
             ORDER BY created_at DESC`,
            [`%${search}%`]
        );
    } else {
        result = await pool.query(
            `SELECT * FROM events
             ORDER BY created_at DESC`
        );
    }

    return result.rows;
};

const getSingleEvent = async (id: number) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError( 400 , "Invalid event ID");
    }

    const result = await pool.query(
        `SELECT
            e.*,
            u.name AS organizer_name,
            u.email AS organizer_email
         FROM events e
         JOIN users u ON e.organizer_id = u.id
         WHERE e.id = $1`,
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError( 404 , "Event not found");
    }

    const event = result.rows[0];

    return {
        id: event.id,
        title: event.title,
        description: event.description,
        category: event.category,
        date: event.date,
        location: event.location,
        total_seats: event.total_seats,
        available_seats: event.available_seats,
        price: event.price,
        organizer_id: event.organizer_id,
        organizer: {
            id: event.organizer_id,
            name: event.organizer_name,
            email: event.organizer_email
        },
        created_at: event.created_at,
        updated_at: event.updated_at 
    };
};

const updateEvent = async (
    id: number,
    payload: IUpdateEvent,
    organizerId: number
) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError( 400 , "Invalid event ID");
    }

    const fields = Object.keys(payload);

    if (fields.length === 0) {
        throw new AppError( 400 , "Request body cannot be empty");
    }

    const allowedFields = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price"
    ];

    if (fields.some(field => !allowedFields.includes(field))) {
        throw new AppError( 400 , "Invalid update fields");
    }

    const eventResult = await pool.query(
        "SELECT * FROM events WHERE id = $1",
        [id]
    );

    if (eventResult.rows.length === 0) {
        throw new AppError( 404 , "Event not found");
    }

    if (eventResult.rows[0].organizer_id !== organizerId) {
        throw new AppError( 403 , "Unauthorized access");
    }

    if (payload.total_seats !== undefined) {
        if (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
            throw new AppError( 400 , "Total seats must be greater than 0");
        }
    }

    if (payload.price !== undefined && payload.price < 0) {
        throw new AppError( 400 , "Price cannot be negative");
    }

    let availableSeats = eventResult.rows[0].available_seats;

    if (payload.total_seats !== undefined) {
        const soldResult = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
            [id]
        );

        const sold = Number(soldResult.rows[0].sold);

        availableSeats = payload.total_seats - sold;

        if (availableSeats < 0) {
            throw new AppError( 400, "Total seats cannot be less than tickets sold" );
        }
    }


    const result = await pool.query(
        `UPDATE events
         SET
            title = COALESCE($1, title),
            description = COALESCE($2, description),
            category = COALESCE($3, category),
            date = COALESCE($4, date),
            location = COALESCE($5, location),
            total_seats = COALESCE($6, total_seats),
            available_seats = $7,
            price = COALESCE($8, price),
            updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [
            payload.title ?? null,
            payload.description ?? null,
            payload.category ?? null,
            payload.date ?? null,
            payload.location ?? null,
            payload.total_seats ?? null,
            availableSeats,
            payload.price ?? null,
            id
        ]
    );

    return result.rows[0];
};


const deleteEvent = async (id: number, organizerId: number) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError( 400 , "Invalid event ID");
    }

  
    const eventResult = await pool.query(
        "SELECT id, organizer_id FROM events WHERE id = $1",
        [id]
    );

    if (eventResult.rows.length === 0) {
        throw new AppError( 404 , "Event not found");
    }

    if (eventResult.rows[0].organizer_id !== organizerId) {
        throw new AppError( 403 , "Unauthorized access");
    }


    const bookingResult = await pool.query(
        `SELECT id FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
         LIMIT 1`,
        [id]
    );

    if (bookingResult.rows.length > 0) {
        throw new AppError( 400 , "Event has confirmed bookings");
    }


    await pool.query(
        "DELETE FROM events WHERE id = $1",
        [id]
    );

    return null;
};

export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};