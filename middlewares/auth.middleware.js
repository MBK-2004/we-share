import { apierror } from "../utils/apierror.js";
import { asyncHandler } from "../utils/asynhandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export const verifyJWT = asyncHandler(async (req, res, next) => {

    const token =
        req.cookies?.accesstoken ||
        req.header("Authorization")?.replace(/^Bearer\s+/i, "");

    console.log("COOKIE TOKEN:", req.cookies?.accesstoken);
    console.log("AUTH HEADER:", req.header("Authorization"));
    console.log("FINAL TOKEN:", token);

    if (!token) {
        throw new apierror(401, "unauthorized request");
    }

    const decodedToken = jwt.verify(
        token,
        process.env.Access_Token_Secret
    );

    const user = await User.findById(decodedToken?._id)
        .select("-password -refreshtoken");

    if (!user) {
        throw new apierror(401, "Invalid access token");
    }

    req.user = user;

    next();
});