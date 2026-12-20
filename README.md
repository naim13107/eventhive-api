# EventHive – Event & Ticket Booking Platform
 
REST API for community events: organizers create events, attendees book tickets against a seat-count inventory.
 
**Stack:** Node.js 22 · TypeScript (strict) · Express 5 · PostgreSQL (`pg` Pool, raw parameterized SQL, no ORM) · bcrypt · jsonwebtoken
 
## Links
 
| | |
|---|---|
| Live API | https://eventhive-api-drab.vercel.app/api/v1 |
| GitHub | https://github.com/naim13107/eventhive-api |
| Interview Video |video 1 : https://drive.google.com/file/d/1YaXk59y890qyyippvsWSunEZblseffmf/view?usp=sharing 
                   video 2 : https://drive.google.com/file/d/1lskgBkX1QJNVaculb_vbQ39Gw6vH3y0e/view?usp=sharing |
 
## Features
 
- Signup / login with bcrypt (10 rounds) and JWT; roles `attendee` and `organizer`
- Organizers create, update and delete **their own** events
- Public event list with case-insensitive search on title / description
- Booking with seat validation, automatic `total_price`, and transactions with row locking (no overselling)
- Cancelling a booking returns the seats; updating `total_seats` recalculates `available_seats`
- DB-level `CHECK`, `UNIQUE`, `NOT NULL`, foreign keys and cascade delete
- Central error middleware with a custom `AppError` class
 
## Project Structure
 
```
src/
├── app.ts, server.ts
├── config/        db.ts (pool + auto table creation), env.ts
├── middleware/    auth.middleware.ts, error.middleware.ts
├── utils/         AppError.ts, sendRespone.ts
├── types/         index.ts (req.user typing, Role)
└── modules/
    ├── auth/      route · controller · service · interface
    ├── event/     route · controller · service · interface
    └── booking/   route · controller · service · interface
```
 
## Setup
 
Requires Node.js 22+, npm and a PostgreSQL database.
 
```bash
git clone https://github.com/naim13107/eventhive-api.git
cd eventhive-api
npm install
cp .env.example .env      # fill in your values
npm run dev               # development
npm run build && npm start   # production
```
 
Tables are created automatically on startup.
 
### Environment variables (`.env.example`)
 
```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/eventhive?sslmode=require
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=7d
```
 
## API Reference
 
Base URL: `/api/v1`
 
Protected routes need `Authorization: Bearer <token>` (or just `Authorization: <token>`).
 
Success: `{ "success": true, "message": "...", "data": ... }`
Error: `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` (`errors` only for validation failures)
 
| # | Method | Endpoint | Access | Success | Errors |
|---|--------|----------|--------|---------|--------|
| 1 | POST | `/auth/signup` | Public | 201 | 400, 409 |
| 2 | POST | `/auth/login` | Public | 200 | 400, 401 |
| 3 | POST | `/events` | Organizer | 201 | 400, 401, 403 |
| 4 | GET | `/events?search=` | Public | 200 | – |
| 5 | GET | `/events/:id` | Public | 200 | 400, 404 |
| 6 | PATCH | `/events/:id` | Organizer (owner) | 200 | 400, 401, 403, 404 |
| 7 | DELETE | `/events/:id` | Organizer (owner) | 200 | 400, 401, 403, 404 |
| 8 | POST | `/bookings` | Any logged-in user | 201 | 400, 401, 403, 404 |
| 9 | GET | `/bookings` | Any logged-in user | 200 | 401 |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner | 200 | 400, 401, 403, 404, 409 |
 
### 1. Signup – `POST /auth/signup`
 
```json
{ "name": "Sarah Connor", "email": "sarah@eventhive.com", "password": "securePassword123", "role": "organizer" }
```
`role` is optional (default `attendee`). **201** → `data`: `id, name, email, role, created_at, updated_at` (no password).
`409` if the email already exists.
 
### 2. Login – `POST /auth/login`
 
```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```
**200** → `data`: `{ "token": "...", "user": { "id", "name", "email", "role" } }`
`401 Invalid email or password` for both unknown email and wrong password.
 
### 3. Create Event – `POST /events` (organizer)
 
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns.",
  "category": "tech",
  "date": "2026-12-25T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
**201** → the event, with `available_seats = total_seats`, `price` as a string (`"1500.00"`), and `organizer_id` taken from the token. `403` if the caller is not an organizer.
 
### 4. List Events – `GET /events` · `GET /events?search=TypeScript`
 
Newest first. Empty result → `200` with `"data": []`.
 
### 5. Get Event – `GET /events/:id`
 
Same fields as above plus `"organizer": { "id", "name", "email" }`.
 
### 6. Update Event – `PATCH /events/:id` (owner)
 
Send at least one of: `title, description, category, date, location, total_seats, price`.
 
```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```
- `available_seats = new total_seats − confirmed tickets sold`
- `400` if `total_seats` is lower than the tickets sold
- Price changes affect only future bookings
 
### 7. Delete Event – `DELETE /events/:id` (owner)
 
`400` if the event has confirmed bookings; otherwise deleted (cancelled bookings cascade). **200** → `"data": null`.
 
### 8. Book Tickets – `POST /bookings`
 
```json
{ "event_id": 1, "tickets_booked": 2 }
```
Checks, in order: event exists (`404`) → not the organizer's own event (`403`) → event not in the past (`400`) → enough seats (`400`).
`total_price = price × tickets_booked`. **201** → booking with `status: "confirmed"`.
 
### 9. My Bookings – `GET /bookings`
 
Only the caller's bookings, newest first:
```json
{ "id": 1, "event": { "id": 1, "title": "...", "date": "...", "location": "..." },
  "tickets_booked": 2, "total_price": "3000.00", "status": "confirmed", "created_at": "..." }
```
 
### 10. Cancel Booking – `PATCH /bookings/:id/cancel`
 
Checks, in order: booking exists (`404`) → belongs to caller (`403`) → not already cancelled (`409`) → event not started (`400`).
Sets `status: "cancelled"` and returns the seats to the event.
 
## Database
 
| Table | Columns |
|---|---|
| `users` | id, name, email (unique), password (hashed), role (`attendee`/`organizer`), created_at, updated_at |
| `events` | id, title, description, category, date, location, total_seats (> 0), available_seats (0 ≤ x ≤ total_seats), price (≥ 0, NUMERIC(10,2)), organizer_id → users, created_at, updated_at |
| `bookings` | id, event_id → events (ON DELETE CASCADE), attendee_id → users, tickets_booked (> 0), total_price, status (`confirmed`/`cancelled`), created_at, updated_at |
 
## Status Codes
 
`200` OK · `201` Created · `400` validation / business rule · `401` missing, invalid or expired token · `403` wrong role or not the owner · `404` not found · `409` conflict · `500` server error
 
