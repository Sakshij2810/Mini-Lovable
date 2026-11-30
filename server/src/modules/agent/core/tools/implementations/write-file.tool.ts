// ------------------------------------------------------------
// Tool 3: WRITE FILE
// ------------------------------------------------------------

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function writeFileTool(
  filePath: string,
  content: string,
  workspaceDirectory = process.cwd(),
) {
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
