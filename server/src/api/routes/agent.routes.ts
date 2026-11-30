import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import { createAgentRun, streamAgentRunEvents } from "../controllers/agent.controller.js";
import { env } from "../../lib/env.js";

const agentRouter = express.Router();

// The Bash tool currently runs with the server's OS privileges; do not expose
// agent execution in production until it is moved into an OS/container sandbox.
agentRouter.use((_req, res, next) => {
  if (env.NODE_ENV === "production") {
    return res.status(503).json({
      success: false,
      message: "Agent execution is disabled until a command sandbox is configured.",
    });
  }
  next();
});

agentRouter.post("/runs", isAuth, createAgentRun);
agentRouter.get("/runs/:runId/events", isAuth, streamAgentRunEvents);

export default agentRouter;
