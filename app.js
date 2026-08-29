import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import userRoutes from "./routes/user.routes.js";

console.log("APP.JS IS RUNNING");

const app = express();

// Middleware
app.use(
    cors({
        origin: process.env.CORS_URL,
        credentials: true,
    })
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(express.static("public"));


app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    console.log("CONTENT-TYPE:", req.headers["content-type"]);
    console.log("BODY:", req.body);
    next();
});

app.get("/test", (req, res) => {
    console.log("TEST ROUTE HIT");

    res.status(200).send("Server is working");
});
app.use("/api/v2/users", userRoutes);

export { app };