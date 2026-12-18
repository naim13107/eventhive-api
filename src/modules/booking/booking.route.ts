import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth.middleware";

const router = Router();

router.post("/", auth(), bookingController.bookTicket);

router.get("/", auth(), bookingController.getUserBooking);

router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingsRoute = router;