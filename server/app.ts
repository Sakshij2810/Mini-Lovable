import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import type { ErrorRequestHandler } from "express";

import authRouter from "./src/api/routes/auth.routes.js";
import { env } from "./src/lib/env.js";
import { main } from "./src/modules/agent/agent.service.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);

app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Hello from server");
});

app.use("/api/v1/auth", authRouter);

// console.log("Hello via Bun!");
// main();

// Centralized error handling
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  console.error("Request error:", err);

  // Other unexpected errors
  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
};

app.use(errorHandler);

export default app;

// app.ts: creates and exports the Express application.
