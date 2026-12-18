import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { IBooking } from "./booking.interface";

const bookTicket = async (payload: IBooking, attendeeId: number) => {
    const { event_id, tickets_booked } = payload;

    if (!event_id || !tickets_booked || event_id === undefined || tickets_booked === undefined) {
        throw new AppError( 400 , "Event ID and tickets booked are required");
    }

    if (!Number.isInteger(event_id) || event_id <= 0) {
        throw new AppError( 400 , "Invalid event ID");
    }

    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new AppError( 400 , "Tickets booked must be greater than 0");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            "SELECT * FROM events WHERE id = $1 FOR UPDATE",
            [event_id]
        );

        if (eventResult.rows.length === 0) {
            throw new AppError(404,"Event not found");
        }

        const event = eventResult.rows[0];

        if (event.organizer_id === attendeeId) {
            throw new AppError(403,"Organizers cannot book their own events");
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError( 400 , "Event has already passed");
        }

        if (event.available_seats < tickets_booked) {
            throw new AppError( 400 , "Insufficient available seats for this event");
        }

        await client.query(
            `UPDATE events
             SET available_seats = available_seats - $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [tickets_booked, event_id]
        );
        const total_price = Number(event.price) * tickets_booked;

        const result = await client.query(
            `INSERT INTO bookings
             (event_id, attendee_id, tickets_booked, total_price, status)
             VALUES ($1, $2, $3, $4 , 'confirmed')
             RETURNING *`,
            [event_id, attendeeId, tickets_booked, total_price]
        );

        await client.query("COMMIT");

        return result.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};

const getUserBooking = async (attendeeId: number) => {
    const result = await pool.query(
        `SELECT
            b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            e.id AS event_id,
            e.title AS event_title,
            e.date AS event_date,
            e.location AS event_location
         FROM bookings b
         JOIN events e ON b.event_id = e.id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC`,
        [attendeeId]
    );

    return result.rows.map(booking => ({
        id: booking.id,
        event: {
            id: booking.event_id,
            title: booking.event_title,
            date: booking.event_date,
            location: booking.event_location
        },
        tickets_booked: booking.tickets_booked,
        total_price: booking.total_price,
        status: booking.status,
        created_at: booking.created_at
    }));
};

const cancelBooking = async (id: number, attendeeId: number) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(400 , "Invalid booking ID");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const bookingResult = await client.query(
            `SELECT b.*, e.date AS event_date
             FROM bookings b
             JOIN events e ON b.event_id = e.id
             WHERE b.id = $1
             FOR UPDATE OF b, e`,
            [id]
        );

        if (bookingResult.rows.length === 0) {
            throw new AppError(404 , "Booking not found");
        }

        const booking = bookingResult.rows[0];

        if (booking.attendee_id !== attendeeId) {
            throw new AppError( 403 ,"Unauthorized access");
        }

        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking already cancelled");
        }

        if (new Date(booking.event_date).getTime() <= Date.now()) {
            throw new AppError( 400 , "Cannot cancel booking after the event has started");
        }

        const result = await client.query(
            `UPDATE bookings
             SET status = 'cancelled',
                 updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        await client.query(
            `UPDATE events
             SET available_seats = available_seats + $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [booking.tickets_booked, booking.event_id]
        );

        await client.query("COMMIT");

        return result.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};

export const bookingService = {
    bookTicket,
    getUserBooking,
    cancelBooking
};