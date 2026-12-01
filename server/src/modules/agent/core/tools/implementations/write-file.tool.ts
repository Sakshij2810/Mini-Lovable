// ------------------------------------------------------------
// Tool 3: WRITE FILE
// ------------------------------------------------------------

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentWorkspace } from "../../../sandbox/agent-workspace";

export async function writeFileTool(
  filePath: string,
  content: string,
  workspaceDirectory: string | AgentWorkspace = process.cwd(),
) {
  if (typeof workspaceDirectory !== "string") {
    const workspaceRoot = workspaceDirectory.root;
    const fullPath = path.posix.resolve(workspaceRoot, filePath);
    const relativePath = path.posix.relative(workspaceRoot, fullPath);
    if (!relativePath || relativePath === ".." || relativePath.startsWith("../") || path.posix.isAbsolute(relativePath)) {
      throw new Error("Invalid file path: Path must remain inside the sandbox project.");
    }
    let previousContent: string | undefined;
    try {
      previousContent = await workspaceDirectory.readFile(relativePath);
    } catch {
      // A missing file is expected for new writes.
    }
    if (previousContent === content) {
      return { success: true, file: relativePath, created: false, updated: false, bytesWritten: Buffer.byteLength(content, "utf8"), alreadyCurrent: true, message: "The file already contains this exact content; no rewrite was performed. Continue with the next incomplete requirement." };
    }
    await workspaceDirectory.writeFile(relativePath, content);
    return { success: true, file: relativePath, created: previousContent === undefined, updated: previousContent !== undefined, bytesWritten: Buffer.byteLength(content, "utf8"), message: "File written successfully inside the E2B sandbox." };
  }
  const workspaceRoot = path.resolve(workspaceDirectory);
  const fullPath = path.resolve(workspaceRoot, filePath);
  const relativePath = path.relative(workspaceRoot, fullPath);

  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error(
      "Invalid file path: Path must remain inside the workspace.",
    );
  }

  let fileAlreadyExisted = false;
  try {
    const existingContent = await readFile(fullPath, "utf8");
    fileAlreadyExisted = true;
    if (existingContent === content) {
      return {
        success: true,
        file: relativePath,
      created: false,
      updated: false,
        bytesWritten: Buffer.byteLength(content, "utf8"),
        alreadyCurrent: true,
        message:
          "The file already contains this exact content; no rewrite was performed. Continue with the next incomplete requirement.",
      };
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, content, "utf8");

  return {
    success: true,
    file: relativePath,
    created: !fileAlreadyExisted,
    updated: fileAlreadyExisted,
    bytesWritten: Buffer.byteLength(content, "utf8"),
    message: "File written successfully.",
  };
}
