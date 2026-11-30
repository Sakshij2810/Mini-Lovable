import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const ARCHIVE_ROOT = path.join(os.tmpdir(), "mini-lovable-agent-archives");
const ARCHIVE_SESSION_ID = randomUUID();

type ArchiveRecord = {
  task: string;
  tool: "write_file" | "bash";
  targetPath?: string;
  command?: string;
  content?: string;
  exitCode: number;
  stdout?: string;
  stderr?: string;
  createdAt: string;
};

export type ArchivedToolResult = {
  archivePath: string;
  task: string;
  summary: string;
};

/* isAlreadyArchived(value):
Checks whether a tool call’s arguments already contain an archive reference, preventing repeated archiving.
*/
export function isAlreadyArchived(value: string): boolean {
  return value.includes("[Full write details archived at ");
}

/* isBashWriteCommand(command):
Uses pattern matching to decide whether a Bash command appears to write or modify files.
*/
export function isBashWriteCommand(command: string): boolean {
  return /(?:>|>>|\btee\b|\btouch\b|\bsed\s+-i\b|\bperl\s+-i\b|\.write_text\s*\(|\.write_bytes\s*\(|\bwriteFile(?:Sync)?\s*\(|\bopen\s*\([^\n]*,[^\n]*["']w)/i.test(
    command,
  );
}

/* archiveToolResult(record):

Writes the task, file content or Bash command, and captured output to a JSON file under the operating system’s temporary directory. It returns the archive path and a short description.
*/
export async function archiveToolResult(
  record: ArchiveRecord,
): Promise<ArchivedToolResult> {
  const sessionDirectory = path.join(ARCHIVE_ROOT, ARCHIVE_SESSION_ID);
  await mkdir(sessionDirectory, { recursive: true });

  const archivePath = path.join(sessionDirectory, `${randomUUID()}.json`);
  await writeFile(archivePath, `${JSON.stringify(record, null, 2)}\n`, "utf8");

  const target = record.targetPath ? ` to ${record.targetPath}` : "";
  return {
    archivePath,
    task: record.task,
    summary: `Successfully wrote${target}. Full command/output and generated content are archived locally. Read ${archivePath} if exact details are needed.`,
  };
}
