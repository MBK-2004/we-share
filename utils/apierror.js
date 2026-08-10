class apierror extends Error {
    constructor(
        statusCode,
        message="Something went wrong",
        error=[],
        stack=""
    ) {
        super(message);
        this.statusCode = statusCode;
        this.data=null;
        this.error = error;
        this.stack = stack;
        this.success=false;
        this.message=message;

        if(stack){
            this.stack = stack;
        }else{
            Error.captureStackTrace(this, this.constructor);
        }
    }
}
export {apierror}