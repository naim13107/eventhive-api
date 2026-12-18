import type { Role } from "../../types";


export interface IUser {
    name: string;
    email: string;
    password: string;
    role?: Role;
}

export interface ILogin {
    email: string;
    password: string;
}