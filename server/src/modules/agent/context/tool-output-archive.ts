import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ARCHIVE_ROOT = path.join(
  process.cwd(),
  "temp",
  "mini-lovable-agent-archives",
);
const SESSION_ID = randomUUID();

async function writeArchive(record: Record<string, unknown>): Promise<string> {
  const sessionDirectory = path.join(ARCHIVE_ROOT, SESSION_ID);
  await mkdir(sessionDirectory, { recursive: true });

  const archivePath = path.join(sessionDirectory, `${randomUUID()}.json`);
  await writeFile(
    archivePath,
    `${JSON.stringify({ ...record, createdAt: new Date().toISOString() }, null, 2)}\n`,
    "utf8",
  );
  return archivePath;
}

export async function archiveSuccessfulWrite(input: {
  task: string;
  path: string;
  content: string;
}): Promise<string> {
  return writeArchive({ tool: "write_file", ...input });
}

export async function archiveLargeToolOutput(input: {
  command: string;
  exitCode: number | string;
  stdout: string;
  stderr: string;
}): Promise<string> {
  return writeArchive({ tool: "bash", ...input });
}
