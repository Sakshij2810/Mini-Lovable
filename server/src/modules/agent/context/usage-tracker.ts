import { mkdir, readFile, writeFile } from "node:fs/promises";
import { AsyncLocalStorage } from "node:async_hooks";
import path from "node:path";
import { MODEL } from "../config/models";

// Groq's Free Plan reference for openai/gpt-oss-20b. The user's organization
// may have a different plan or a custom limit; this is not fetched from Groq.
const FREE_PLAN_DAILY_TOKEN_REFERENCE = 200_000;
const DAILY_LEDGER_PATH = path.resolve(process.cwd(), "temp", "groq-token-usage.json");

type TokenUsage = {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

type DailyLedger = TokenUsage & {
  date: string;
  model: string;
};

const emptyUsage = (): TokenUsage => ({
  calls: 0,
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
});

const taskUsageStorage = new AsyncLocalStorage<TokenUsage>();
let legacyTaskUsage = emptyUsage();
let ledgerWriteQueue: Promise<void> = Promise.resolve();

export function beginTaskUsage(): void {
  legacyTaskUsage = emptyUsage();
}

export async function withTaskUsage<T>(
  operation: () => Promise<T>,
): Promise<{ result: T; usage: TokenUsage }> {
  const usage = emptyUsage();
  const result = await taskUsageStorage.run(usage, operation);
  return { result, usage: { ...usage } };
}

export function recordGroqUsage(usage: {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}): void {
  const taskUsage = taskUsageStorage.getStore() ?? legacyTaskUsage;
  taskUsage.calls++;
  taskUsage.inputTokens += usage.prompt_tokens;
  taskUsage.outputTokens += usage.completion_tokens;
  taskUsage.totalTokens += usage.total_tokens;
}

async function readDailyLedger(date: string): Promise<DailyLedger> {
  try {
    const stored = JSON.parse(await readFile(DAILY_LEDGER_PATH, "utf8")) as Partial<DailyLedger>;
    if (
      stored.date === date &&
      stored.model === MODEL &&
      typeof stored.totalTokens === "number" &&
      typeof stored.inputTokens === "number" &&
      typeof stored.outputTokens === "number" &&
      typeof stored.calls === "number"
    ) {
      return stored as DailyLedger;
    }
  } catch {
    // First run, missing ledger, or unreadable JSON: start a fresh local count.
  }

  return { date, model: MODEL, ...emptyUsage() };
}

export async function finishTaskUsage(taskUsage: TokenUsage = legacyTaskUsage): Promise<{
  task: TokenUsage;
  dailyTrackedTokens: number;
  dailyReferenceLimitTokens: number;
  dailyReferenceRemainingTokens: number;
  dailyLimitSource: string;
}> {
  const date = new Date().toISOString().slice(0, 10);
  const configuredLimit = Number(process.env.GROQ_DAILY_TOKEN_LIMIT);
  const referenceLimit =
    Number.isSafeInteger(configuredLimit) && configuredLimit > 0
      ? configuredLimit
      : FREE_PLAN_DAILY_TOKEN_REFERENCE;

  let daily = await readDailyLedger(date);
  const writeLedger = async () => {
    daily = await readDailyLedger(date);
    daily.calls += taskUsage.calls;
    daily.inputTokens += taskUsage.inputTokens;
    daily.outputTokens += taskUsage.outputTokens;
    daily.totalTokens += taskUsage.totalTokens;
    try {
      await mkdir(path.dirname(DAILY_LEDGER_PATH), { recursive: true });
      await writeFile(DAILY_LEDGER_PATH, `${JSON.stringify(daily, null, 2)}\n`, "utf8");
    } catch (error) {
      console.warn("Could not save the local Groq daily usage ledger:", error);
    }
  };
  ledgerWriteQueue = ledgerWriteQueue.then(writeLedger, writeLedger);
  await ledgerWriteQueue;

  return {
    task: { ...taskUsage },
    dailyTrackedTokens: daily.totalTokens,
    dailyReferenceLimitTokens: referenceLimit,
    dailyReferenceRemainingTokens: Math.max(0, referenceLimit - daily.totalTokens),
    dailyLimitSource:
      process.env.GROQ_DAILY_TOKEN_LIMIT
        ? "GROQ_DAILY_TOKEN_LIMIT setting"
        : "Groq Free Plan reference; your organization limit may differ",
  };
}
