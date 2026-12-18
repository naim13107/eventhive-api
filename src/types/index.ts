
declare global {  
    namespace Express {
        interface Request {
            user ?: {
                id: number;
                role: Role;
            }
        }
    }
}

export type Role = 'attendee' | 'organizer';

export const USER_ROLE = {
    attendee : "attendee" ,
    organizer : "organizer",
} as const ;

export {} ;