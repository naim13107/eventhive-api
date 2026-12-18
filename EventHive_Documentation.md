# EventHive -- Event & Ticket Booking Platform

A scalable, modular REST API for managing community events, booking
tickets, and organizing events with role-based access control.

# Project Overview

EventHive is a backend application designed to simplify event management
and ticket booking. It allows users to register as attendees or
organizers, explore available events, reserve tickets, manage bookings,
and organize their own events.

The application uses a modular architecture with separate
authentication, event, and booking modules. It also implements JWT
authentication, role-based authorization, secure password hashing, and
PostgreSQL database management.

# Key Features

-   User registration and login.
-   Secure password hashing using bcrypt.
-   JWT-based authentication.
-   Role-based access control (Attendee and Organizer).
-   Create, retrieve, update, and delete events.
-   Search events by title or description.
-   Book event tickets with automatic seat availability validation.
-   Automatic ticket price calculation.
-   View personal booking history.
-   Cancel bookings and restore available seats.
-   Event ownership verification.
-   Centralized error handling.
-   PostgreSQL database with relational constraints.

# Technology Stack

  Technology              Purpose
  ----------------------- ---------------------------------
  Node.js (22.x / 24.x)   JavaScript runtime
  TypeScript              Strictly typed development
  Express.js 5.x          REST API framework
  PostgreSQL              Relational database
  pg (Pool)               PostgreSQL database connection
  bcrypt                  Password hashing
  jsonwebtoken            JWT authentication
  dotenv                  Environment variable management

# Project Architecture

The project follows a feature-based modular architecture with a simple
layered structure.

``` text
EventHive/
│
├── src/
│   ├── config/
│   │   ├── db.ts
│   │   └── env.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   │
│   ├── utils/
│   │   ├── AppError.ts
│   │   └── sendResponse.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.interface.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.route.ts
│   │   │
│   │   ├── event/
│   │   │   ├── event.interface.ts
│   │   │   ├── event.service.ts
│   │   │   ├── event.controller.ts
│   │   │   └── event.route.ts
│   │   │
│   │   └── booking/
│   │       ├── booking.interface.ts
│   │       ├── booking.service.ts
│   │       ├── booking.controller.ts
│   │       └── booking.route.ts
│   │
│   ├── app.ts
│   └── server.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md

Installation and Setup

Prerequisites

Make sure you have the following installed:

* Node.js 22.x or 24.x
* npm
* PostgreSQL database
* Git

1. Clone the repository

git clone https://github.com/yourusername/eventhive-api.git

2. Navigate to the project directory

cd eventhive-api

3. Install dependencies

npm install

4. Configure environment variables

Create a .env file in the root directory.

Use the following configuration:

PORT=5000
DATABASE_URL=postgresql://username:password@host:5432/database_name
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d

An example environment configuration is also provided in .env.example.

5. Start the development server

npm run dev

The server will start on the configured port.

Example:

Database connected and schema ready
Server running on port 5000

The database tables are initialized automatically when the server starts.

6. Build the project

npm run build

7. Start the production server

npm start

Ensure the corresponding build and start scripts are configured in package.json.

⸻

Environment Variables

Variable    Description Example
PORT    Server port 5000
DATABASE_URL    PostgreSQL connection URL   postgresql://…
JWT_SECRET  Secret key used to sign JWTs    your_secret_key
JWT_EXPIRES_IN  JWT expiration duration 7d

Security Note: Never commit your .env file or expose your JWT secret or database credentials publicly.

⸻

API Documentation

Base URL

Local Development:

http://localhost:5000/api/v1

Live Deployment:

[YOUR_LIVE_DEPLOYMENT_URL]/api/v1

Standard Response Format

Success Response

{
  "success": true,
  "message": "Operation description",
  "data": {}
}

Error Response

{
  "success": false,
  "message": "Error description"
}

Validation errors may additionally include an errors array.

Authentication and Authorization

EventHive supports two user roles:

Role    Permissions
attendee    Browse events, book tickets, view and cancel own bookings
organizer   Attendee permissions except booking own events; create, update and delete own events

Authorization Header

All protected endpoints require a JWT token in the Authorization header.

Both formats are accepted:

Authorization: Bearer YOUR_JWT_TOKEN

Or:

Authorization: YOUR_JWT_TOKEN

HTTP Authentication Status Codes

Status  Description
401 Missing, expired, malformed, or invalid token
403 Insufficient permissions or ownership violation

⸻

Authentication Module

1. User Registration

Endpoint: POST /auth/signup

Access: Public

Registers a new user account. The default role is attendee if no role is provided.

Request Body

{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}

The role field is optional and accepts:

* attendee
* organizer

Success Response

Status: 201 Created

{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}

Error Responses

* 400 – Validation failure.
* 409 – Email already registered.

2. User Login

Endpoint: POST /auth/login

Access: Public

Authenticates a registered user and generates a JWT token.

Request Body

{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "YOUR_JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}

Error Responses

* 400 – Validation failure.
* 401 – Invalid email or password.

⸻

Events Module

3. Create Event

Endpoint: POST /events

Access: Protected (Organizer only)

Creates a new event. The organizer ID is automatically extracted from the authenticated JWT.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Request Body

{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-25T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}

Success Response

Status: 201 Created

{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}

Error Responses

* 400 – Validation failure.
* 401 – Unauthorized.
* 403 – Organizer role required.

4. Get All Events

Endpoint: GET /events

Access: Public

Retrieves all events, ordered by newest first.

Optional Query Parameter

Parameter   Description
search  Case-insensitive partial search on event title or description

Example Requests

Get all events:

GET /events

Search events:

GET /events?search=TypeScript

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}

An empty result returns HTTP 200 with an empty data array.

5. Get Single Event

Endpoint: GET /events/:id

Access: Public

Retrieves a specific event with organizer information.

Example Request

GET /events/1

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}

Error Responses

* 400 – Invalid event ID.
* 404 – Event not found.

6. Update Event

Endpoint: PATCH /events/:id

Access: Protected (Organizer who created the event only)

Updates an existing event. Only the fields included in the request body are modified.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Request Body

At least one updatable field is required.

{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}

Updatable fields:

* title
* description
* category
* date
* location
* total_seats
* price

Business Rules

* Only the event owner can update the event.
* Existing fields remain unchanged if omitted.
* Available seats are recalculated when total seats change.
* New total seats cannot be lower than the number of confirmed tickets already sold.
* Changing the event price affects future bookings only.

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}

Error Responses

* 400 – Validation failure, empty body, or total seats below tickets sold.
* 401 – Unauthorized.
* 403 – Not the event owner.
* 404 – Event not found.

7. Delete Event

Endpoint: DELETE /events/:id

Access: Protected (Organizer who created the event only)

Deletes an event if it has no confirmed bookings.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Business Rules

* Only the event owner can delete the event.
* Events with confirmed bookings cannot be deleted.
* Cancelled bookings are automatically removed through the database cascade rule.

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}

Error Responses

* 400 – Event has confirmed bookings.
* 401 – Unauthorized.
* 403 – Not the event owner.
* 404 – Event not found.

⸻

Bookings Module

8. Book Event Tickets

Endpoint: POST /bookings

Access: Protected (Attendee or Organizer)

Allows an authenticated user to reserve tickets for an event.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Request Body

{
  "event_id": 1,
  "tickets_booked": 2
}

Business Rules

* The event must exist.
* Organizers cannot book their own events.
* Events that have already started cannot be booked.
* Requested tickets cannot exceed available seats.
* Total price is automatically calculated.
* Available seats are reduced after successful booking.
* Booking and seat updates are handled together using database transactions.

Success Response

Status: 201 Created

{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}

Error Responses

* 400 – Validation failure, insufficient seats, or event already passed.
* 401 – Unauthorized.
* 403 – Organizer attempting to book their own event.
* 404 – Event not found.

9. Get User Bookings

Endpoint: GET /bookings

Access: Protected (Any authenticated user)

Retrieves the booking history of the currently authenticated user.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-25T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}

Bookings are returned in newest-first order.

An empty booking history returns HTTP 200 with an empty data array.

Error Responses

* 401 – Unauthorized.

10. Cancel Booking

Endpoint: PATCH /bookings/:id/cancel

Access: Protected (Booking owner only)

Cancels an existing booking and restores the reserved seats to the event.

Headers

Authorization: Bearer YOUR_JWT_TOKEN

Example Request

PATCH /bookings/1/cancel

Business Rules

* The booking must exist.
* Only the booking owner can cancel it.
* Already-cancelled bookings cannot be cancelled again.
* Bookings cannot be cancelled after the event has started.
* Available seats are restored after successful cancellation.

Success Response

Status: 200 OK

{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}

Error Responses

* 400 – Invalid booking ID or event already passed.
* 401 – Unauthorized.
* 403 – Booking belongs to another user.
* 404 – Booking not found.
* 409 – Booking already cancelled.

⸻

Database Schema

EventHive uses PostgreSQL with three relational tables.

1. Users

Stores registered user information.

Field   Description
id  Primary key
name    User’s full name
email   Unique email address
password    Bcrypt-hashed password
role    attendee or organizer
created_at  Account creation timestamp
updated_at  Last update timestamp

2. Events

Stores event information and ticket inventory.

Field   Description
id  Primary key
title   Event title
description Event description
category    Event category
date    Event date and time
location    Event venue
total_seats Maximum ticket capacity
available_seats Remaining available seats
price   Price per ticket
organizer_id    Foreign key referencing users.id
created_at  Event creation timestamp
updated_at  Last update timestamp

3. Bookings

Stores ticket reservations and booking information.

Field   Description
id  Primary key
event_id    Foreign key referencing events.id
attendee_id Foreign key referencing users.id
tickets_booked  Number of reserved tickets
total_price Automatically calculated booking price
status  confirmed or cancelled
created_at  Booking creation timestamp
updated_at  Last update timestamp

Database Integrity

The database enforces:

* Primary key constraints.
* Unique email addresses.
* Foreign key relationships.
* NOT NULL constraints.
* Role and booking status restrictions.
* Positive ticket capacity.
* Non-negative available seats and ticket prices.
* Cascade deletion of bookings when an event is deleted.

⸻

Error Handling

EventHive uses centralized error-handling middleware and a custom AppError class.

The following HTTP status codes are supported:

Status  Description
200 Successful operation
201 Resource created successfully
400 Bad request or validation failure
401 Authentication failure
403 Authorization failure
404 Resource not found
409 Resource conflict
500 Internal server error

Unexpected server errors do not expose stack traces or raw SQL errors in API responses.

⸻

Deployment Information

Live Backend URL

[Add your deployed backend URL here]

PostgreSQL Hosting

[NeonDB / Supabase / Aiven – Add your database provider]

GitHub Repository

[Add your public GitHub repository URL here]

⸻

Technical Interview Video

Interview Video Link:

[Add your public Google Drive or YouTube video URL here]

The interview video should explain the implementation of any two selected technical topics from the assignment, such as:

1. JWT Authentication Flow.
2. Role-Based Authorization (RBAC).

⸻

Author

Project: EventHive – Event & Ticket Booking Platform

Assignment: Assignment 2 – Backend Development

Repository: [GitHub Repository URL]

Live API: [Deployment URL]

⸻

EventHive is developed as an academic backend development project, focusing on modular architecture, secure authentication, relational database management, and reliable event ticket booking.
```
