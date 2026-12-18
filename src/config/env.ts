import dotenv from "dotenv"
import path from "path"
import type { StringValue } from "ms";

dotenv.config({
    path : path.join(process.cwd(), '.env')
})



const config = {
    DATABASE_URL: process.env.DATABASE_URL as string,
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_EXPIRES_IN: (process.env.JWT_EXPIRES_IN || "7d") as StringValue,
    PORT: Number(process.env.PORT) || 5000,
};

export default config;