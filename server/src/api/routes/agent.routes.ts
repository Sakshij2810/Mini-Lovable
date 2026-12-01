import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import { createAgentRun, streamAgentRunEvents } from "../controllers/agent.controller.js";
import { env } from "../../lib/env.js";

const agentRouter = express.Router();

agentRouter.use((_req, res, next) => {
  if (!env.E2B_API_KEY) {
    return res.status(503).json({
      success: false,
      message: "Agent execution is unavailable because sandbox configuration is missing.",
    });
  }
  next();
});

agentRouter.post("/runs", isAuth, createAgentRun);
agentRouter.get("/runs/:runId/events", isAuth, streamAgentRunEvents);

export default agentRouter;
