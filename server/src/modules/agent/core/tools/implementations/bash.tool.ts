import { promisify } from "node:util";
import { exec } from "node:child_process";
import { logger } from "../../../utils/logger";
// ------------------------------------------------------------
// Tool 2: BASH
// ------------------------------------------------------------

const execAsync = promisify(exec);

const MAX_STDOUT_CHARS = 4_000;
const MAX_STDERR_CHARS = 1_000;

function limitOutput(output: string, maxChars: number) {
  if (output.length <= maxChars) {
    return {
      output,
      truncated: false,
      originalLength: output.length,
    };
  }

  const half = Math.floor(maxChars / 2);

  return {
    output:
      output.slice(0, half) +
      "\n\n... OUTPUT TRUNCATED ...\n\n" +
      output.slice(-half),
    truncated: true,
    originalLength: output.length,
  };
}

export async function bashTool(command: string) {
  logger.command(`running command: ${command}`);

  try {
    const result = await execAsync(command, {
      cwd: process.cwd(),
      maxBuffer: 5 * 1024 * 1024,
      timeout: 30_000,
    });

    const stdout = limitOutput(result.stdout, MAX_STDOUT_CHARS);

    const stderr = limitOutput(result.stderr, MAX_STDERR_CHARS);

    return {
      exitCode: 0,
      stdout: stdout.output,
      stderr: stderr.output,
      outputTruncated: stdout.truncated || stderr.truncated,
      originalOutputLength: stdout.originalLength + stderr.originalLength,
    };
  } catch (error: any) {
    const stdout = limitOutput(error.stdout || "", MAX_STDOUT_CHARS);

    const stderr = limitOutput(error.stderr || String(error), MAX_STDERR_CHARS);

    return {
      exitCode: error.code ?? 1,
      stdout: stdout.output,
      stderr: stderr.output,
      outputTruncated: stdout.truncated || stderr.truncated,
      originalOutputLength: stdout.originalLength + stderr.originalLength,
    };
  }
}
