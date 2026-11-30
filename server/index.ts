import app from "./app.js";
import pool from "./src/database/db.js";
import { env } from "./src/lib/env.js";
import { ensureAgentSchema, failInterruptedAgentRuns } from "./src/database/ensure-agent-schema.js";

const PORT = env.PORT || 8000;

async function startServer() {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Add it to your .env file.");
  }

  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing. Add it to your .env file.");
  }

  await pool.query("SELECT 1");
  await ensureAgentSchema();
  const interruptedRuns = await failInterruptedAgentRuns();

  console.log("PostgreSQL connected successfully!");

  console.log("Agent run tables are ready.");
  if (interruptedRuns > 0) {
    console.log(`Marked ${interruptedRuns} interrupted agent run(s) as failed.`);
  }

  app.listen(PORT, () => {
    console.log(`Server is running on PORT ${PORT}`);
  });
}

startServer().catch((error) => {
  console.log(error);
  console.error("Could not start the server:", error.message);
  process.exit(1);
});

// index.ts : starts the actual server.
