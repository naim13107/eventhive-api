import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db";
import config from "../../config/env";
import AppError from "../../utils/AppError";
import type { ILogin, IUser } from "./auth.interface";



const signUpIntoDB = async (payload:IUser) => {
    const { name, email, password, role = "attendee"} = payload;

    if (!name || !email || !password) {
        throw new AppError(400 , "All fields are required",);
    }

    if (!["attendee", "organizer"].includes(role)) {
        throw new AppError(400 , "Invalid user role",);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError(400 , "Invalid email address",);
    }

    const existingUser = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
    );

    if (existingUser.rows.length > 0) {
        throw new AppError( 409 , "Email already registered");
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

    } catch (error : any) {
        if(error.code === "23505") 
        {
            throw new AppError( 409 , "Email already registered");
        }
        throw error;
    }
};

const loginFromDB = async (payload:ILogin ) => {
    const { email, password } = payload;

  
    if (!email || !password) {
        throw new AppError(400 , "Email and password are required",);
    }

    const result = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );

    const user = result.rows[0];

    if (!user) {
        throw new AppError( 401, "Invalid email or password");
    }

    const isPasswordMatched = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordMatched) {
        throw new AppError( 401, "Invalid email or password");
    }

    const token = jwt.sign(
        {
            id: user.id,
            role: user.role
        },
        config.JWT_SECRET,
        {
            expiresIn: config.JWT_EXPIRES_IN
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

export const authService = {
    signUpIntoDB ,
    loginFromDB  
};