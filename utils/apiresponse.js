class apiresponse {
    constructor(status, message="Success", data) {
        this.status = status;
        this.message = message;
        this.data = data;
    }
}
export {apiresponse}