
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  PORT: Number(process.env.PORT) || 5e3
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.DATABASE_URL
});
var initDB = async () => {
  await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id         SERIAL PRIMARY KEY,
            name       VARCHAR(255) NOT NULL,
            email      VARCHAR(255) NOT NULL UNIQUE,
            password   VARCHAR(255) NOT NULL,
            role       VARCHAR(20) NOT NULL DEFAULT 'attendee'
                       CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);
  await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
            id              SERIAL PRIMARY KEY,
            title           VARCHAR(255) NOT NULL,
            description     TEXT NOT NULL,
            category        VARCHAR(100) NOT NULL,
            date            TIMESTAMPTZ NOT NULL,
            location        VARCHAR(255) NOT NULL,
            total_seats     INTEGER NOT NULL CHECK (total_seats > 0),
            available_seats INTEGER NOT NULL,
            price           NUMERIC(10,2) NOT NULL CHECK (price >= 0),
            organizer_id    INTEGER NOT NULL REFERENCES users(id),
            created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT events_available_seats_range
                CHECK (
                    available_seats >= 0
                    AND available_seats <= total_seats
                )
        );
    `);
  await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id             SERIAL PRIMARY KEY,
            event_id       INTEGER NOT NULL
                           REFERENCES events(id) ON DELETE CASCADE,
            attendee_id    INTEGER NOT NULL REFERENCES users(id),
            tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
            total_price    NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
            status         VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                           CHECK (status IN ('confirmed', 'cancelled')),
            created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);
  console.log("Database connected and schema ready");
};

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
};
var AppError_default = AppError;

// src/modules/auth/auth.service.ts
var signUpIntoDB = async (payload) => {
  const { name, email, password, role = "attendee" } = payload;
  if (!name || !email || !password) {
    throw new AppError_default(400, "All fields are required");
  }
  if (!["attendee", "organizer"].includes(role)) {
    throw new AppError_default(400, "Invalid user role");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError_default(400, "Invalid email address");
  }
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );
  if (existingUser.rows.length > 0) {
    throw new AppError_default(409, "Email already registered");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role]
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError_default(409, "Email already registered");
    }
    throw error;
  }
};
var loginFromDB = async (payload) => {
  const { email, password } = payload;
  if (!email || !password) {
    throw new AppError_default(400, "Email and password are required");
  }
  const result = await pool.query(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password
  );
  if (!isPasswordMatched) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role
    },
    env_default.JWT_SECRET,
    {
      expiresIn: env_default.JWT_EXPIRES_IN
    }
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signUpIntoDB,
  loginFromDB
};

// src/utils/sendRespone.ts
var sendResponse = (res, data) => {
  return res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendRespone_default = sendResponse;

// src/modules/auth/auth.controller.ts
var signup = async (req, res, next) => {
  try {
    const result = await authService.signUpIntoDB(req.body);
    return sendRespone_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var login = async (req, res, next) => {
  try {
    const result = await authService.loginFromDB(req.body);
    sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  signup,
  login
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var authRoute = router;

// src/middleware/error.middleware.ts
var errorMiddleware = (err, req, res, next) => {
  console.log("Error:", err);
  if (err instanceof AppError_default) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }
  console.error("Unexpected Error:", err);
  return res.status(500).json({
    success: false,
    message: "Internal Server Error"
  });
};
var error_middleware_default = errorMiddleware;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (payload, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  if (!title || !description || !category || !date || !location || total_seats === void 0 || price === void 0) {
    throw new AppError_default(400, "All fields are required");
  }
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError_default(400, "Total seats must be greater than 0");
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError_default(400, "Price must be 0 or greater");
  }
  if (isNaN(new Date(date).getTime())) {
    throw new AppError_default(400, "Invalid event date");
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
var getAllEvents = async (search) => {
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
var getSingleEvent = async (id) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid event ID");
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
    throw new AppError_default(404, "Event not found");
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
var updateEvent = async (id, payload, organizerId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid event ID");
  }
  const fields = Object.keys(payload);
  if (fields.length === 0) {
    throw new AppError_default(400, "Request body cannot be empty");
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
  if (fields.some((field) => !allowedFields.includes(field))) {
    throw new AppError_default(400, "Invalid update fields");
  }
  const eventResult = await pool.query(
    "SELECT * FROM events WHERE id = $1",
    [id]
  );
  if (eventResult.rows.length === 0) {
    throw new AppError_default(404, "Event not found");
  }
  if (eventResult.rows[0].organizer_id !== organizerId) {
    throw new AppError_default(403, "Unauthorized access");
  }
  if (payload.total_seats !== void 0) {
    if (!Number.isInteger(payload.total_seats) || payload.total_seats <= 0) {
      throw new AppError_default(400, "Total seats must be greater than 0");
    }
  }
  if (payload.price !== void 0 && payload.price < 0) {
    throw new AppError_default(400, "Price cannot be negative");
  }
  let availableSeats = eventResult.rows[0].available_seats;
  if (payload.total_seats !== void 0) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    const sold = Number(soldResult.rows[0].sold);
    availableSeats = payload.total_seats - sold;
    if (availableSeats < 0) {
      throw new AppError_default(400, "Total seats cannot be less than tickets sold");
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
var deleteEvent = async (id, organizerId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid event ID");
  }
  const eventResult = await pool.query(
    "SELECT id, organizer_id FROM events WHERE id = $1",
    [id]
  );
  if (eventResult.rows.length === 0) {
    throw new AppError_default(404, "Event not found");
  }
  if (eventResult.rows[0].organizer_id !== organizerId) {
    throw new AppError_default(403, "Unauthorized access");
  }
  const bookingResult = await pool.query(
    `SELECT id FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
         LIMIT 1`,
    [id]
  );
  if (bookingResult.rows.length > 0) {
    throw new AppError_default(400, "Event has confirmed bookings");
  }
  await pool.query(
    "DELETE FROM events WHERE id = $1",
    [id]
  );
  return null;
};
var eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res, next) => {
  try {
    const result = await eventService.createEvent(req.body, req.user.id);
    return sendRespone_default(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getAllEvents2 = async (req, res, next) => {
  try {
    const result = await eventService.getAllEvents(req.query.search);
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getSingleEvent2 = async (req, res, next) => {
  try {
    const result = await eventService.getSingleEvent(Number(req.params.id));
    console.log("Event Result:", result);
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var updateEvent2 = async (req, res, next) => {
  try {
    const result = await eventService.updateEvent(
      Number(req.params.id),
      req.body,
      req.user.id
    );
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent2 = async (req, res, next) => {
  try {
    await eventService.deleteEvent(
      Number(req.params.id),
      req.user.id
    );
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getSingleEvent: getSingleEvent2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var auth = (...roles) => {
  return (req, res, next) => {
    try {
      const header = req.headers.authorization;
      if (!header) {
        throw new AppError_default(401, "Unauthorized access");
      }
      const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header.trim();
      if (!token) {
        throw new AppError_default(401, "Unauthorized access");
      }
      const decoded = jwt2.verify(
        token,
        env_default.JWT_SECRET
      );
      if (typeof decoded === "string" || typeof decoded.id !== "number" || !["attendee", "organizer"].includes(decoded.role)) {
        throw new AppError_default(401, "Unauthorized access");
      }
      if (roles.length > 0 && !roles.includes(decoded.role)) {
        throw new AppError_default(403, "Unauthorized access");
      }
      req.user = {
        id: decoded.id,
        role: decoded.role
      };
      next();
    } catch (error) {
      if (error instanceof AppError_default) {
        return next(error);
      }
      return next(new AppError_default(401, "Unauthorized access"));
    }
  };
};
var auth_middleware_default = auth;

// src/types/index.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/", auth_middleware_default(USER_ROLE.organizer), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvent);
router2.patch("/:id", auth_middleware_default(USER_ROLE.organizer), eventController.updateEvent);
router2.delete("/:id", auth_middleware_default(USER_ROLE.organizer), eventController.deleteEvent);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var bookTicket = async (payload, attendeeId) => {
  const { event_id, tickets_booked } = payload;
  if (!event_id || !tickets_booked || event_id === void 0 || tickets_booked === void 0) {
    throw new AppError_default(400, "Event ID and tickets booked are required");
  }
  if (!Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError_default(400, "Invalid event ID");
  }
  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError_default(400, "Tickets booked must be greater than 0");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [event_id]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError_default(404, "Event not found");
    }
    const event = eventResult.rows[0];
    if (event.organizer_id === attendeeId) {
      throw new AppError_default(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError_default(400, "Event has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError_default(400, "Insufficient available seats for this event");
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
var getUserBooking = async (attendeeId) => {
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
  return result.rows.map((booking) => ({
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
var cancelBooking = async (id, attendeeId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid booking ID");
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
      throw new AppError_default(404, "Booking not found");
    }
    const booking = bookingResult.rows[0];
    if (booking.attendee_id !== attendeeId) {
      throw new AppError_default(403, "Unauthorized access");
    }
    if (booking.status === "cancelled") {
      throw new AppError_default(409, "Booking already cancelled");
    }
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError_default(400, "Cannot cancel booking after the event has started");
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
var bookingService = {
  bookTicket,
  getUserBooking,
  cancelBooking
};

// src/modules/booking/booking.controller.ts
var bookTicket2 = async (req, res, next) => {
  try {
    const result = await bookingService.bookTicket(
      req.body,
      req.user.id
    );
    return sendRespone_default(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var getUserBooking2 = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBooking(
      req.user.id
    );
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var cancelBooking2 = async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(
      Number(req.params.id),
      req.user.id
    );
    return sendRespone_default(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  bookTicket: bookTicket2,
  getUserBooking: getUserBooking2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post("/", auth_middleware_default(), bookingController.bookTicket);
router3.get("/", auth_middleware_default(), bookingController.getUserBooking);
router3.patch("/:id/cancel", auth_middleware_default(), bookingController.cancelBooking);
var bookingsRoute = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingsRoute);
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var main = async () => {
  try {
    await initDB();
    app_default.listen(env_default.PORT, () => {
      console.log(`Server running on port ${env_default.PORT}`);
    });
  } catch (error) {
    console.log("Failed to start server : ", error);
  }
};
main();
//# sourceMappingURL=server.js.map