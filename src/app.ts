import  express, { type Application } from 'express';
import { authRoute } from './modules/auth/auth.route';
import errorMiddleware from './middleware/error.middleware';
import { eventRoute } from './modules/event/event.route';
import { bookingsRoute } from './modules/booking/booking.route';

const app : Application = express()

app.use(express.json())
app.use(express.text())
app.use(express.urlencoded({extended:true}))

app.use('/api/v1/auth' , authRoute) ;
app.use('/api/v1/events' , eventRoute ) ;
app.use('/api/v1/bookings' , bookingsRoute ) ;

app.use(errorMiddleware) ;

export default app ;