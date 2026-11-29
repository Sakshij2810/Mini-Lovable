// ------------------------------------------------------------
// Tool 3: WRITE FILE
// ------------------------------------------------------------

import { writeFile } from "node:fs/promises";
import { mkdir } from "node:fs/promises";
import path from "node:path";

export async function writeFileTool(filePath: string, content: string) {
  // Resolve paths relative to the agent's workspace.
  const workspaceRoot = path.resolve(process.cwd());
  const fullPath = path.resolve(workspaceRoot, filePath);

  // Prevent path traversal outside the workspace.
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

  // Create parent directories when necessary.
  await mkdir(path.dirname(fullPath), { recursive: true });

  // Create or overwrite the file.
  await writeFile(fullPath, content, "utf8");

  return {
    success: true,
    file: relativePath,
    message: "File written successfully.",
  };
}
