import { promisify } from "node:util";
import { exec } from "node:child_process";
import { archiveLargeToolOutput } from "../../../context/tool-output-archive";
import { logger } from "../../../utils/logger";
import type { AgentWorkspace } from "../../../sandbox/agent-workspace";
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

export async function bashTool(command: string, workspace: AgentWorkspace | string = process.cwd()) {
  logger.command(`running command: ${command}`);

  async function formatResult(
    exitCode: number | string,
    rawStdout: string,
    rawStderr: string,
  ) {
    const stdout = limitOutput(rawStdout, MAX_STDOUT_CHARS);
    const stderr = limitOutput(rawStderr, MAX_STDERR_CHARS);
    const wasTruncated = stdout.truncated || stderr.truncated;
    let archivePath: string | undefined;

    if (wasTruncated) {
      try {
        archivePath = await archiveLargeToolOutput({
          command,
          exitCode,
          stdout: rawStdout,
          stderr: rawStderr,
        });
      } catch (error) {
        logger.warning("Could not save the complete Bash output archive.");
        logger.debug("Bash output archive error", error);
      }
    }

    return {
      exitCode,
      stdout: stdout.output,
      stderr: stderr.output,
      outputTruncated: wasTruncated,
      originalOutputLength: stdout.originalLength + stderr.originalLength,
      ...(archivePath ? { archivePath } : {}),
    };
  }

  try {
    if (typeof workspace !== "string") {
      const result = await workspace.run(command, { timeoutMs: 30_000 });
      return await formatResult(result.exitCode, result.stdout, result.stderr);
    }

    const result = await execAsync(command, {
      cwd: workspace,
      maxBuffer: 5 * 1024 * 1024,
      timeout: 30_000,
    });
    return await formatResult(0, result.stdout, result.stderr);
  } catch (error: any) {
    return await formatResult(
      error.code ?? 1,
      error.stdout || "",
      error.stderr || String(error),
    );
  }
}
