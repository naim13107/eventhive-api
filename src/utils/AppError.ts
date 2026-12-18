type TError = {
    field: string;
    message: string;
};

class AppError extends Error {
    public statusCode: number;
    public errors?: TError[] | undefined;

    constructor(statusCode: number, message: string, errors?: TError[]) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

export default AppError;