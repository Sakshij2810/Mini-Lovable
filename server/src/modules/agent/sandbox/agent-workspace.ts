import path from "node:path";
import { CommandExitError, Sandbox } from "e2b";

export const PROJECT_ROOT = "/home/user/project";
export const PREVIEW_PORT = 4173;
const SANDBOX_TIMEOUT_MS = 60 * 60 * 1_000;

export interface AgentWorkspace {
  sandboxId: string;
  root: string;
  run(
    command: string,
    options?: { cwd?: string; timeoutMs?: number },
  ): Promise<{
    exitCode: number;
    stdout: string;
    stderr: string;
  }>;
  readFile(filePath: string): Promise<string>;
  writeFile(filePath: string, content: string): Promise<void>;
  getHost(port: number): string;
  start(command: string, cwd?: string): Promise<void>;
}

class E2BWorkspace implements AgentWorkspace {
  readonly sandboxId: string;
  readonly root = PROJECT_ROOT;

  constructor(private readonly sandbox: Sandbox) {
    this.sandboxId = sandbox.sandboxId;
  }

  async run(
    command: string,
    options: { cwd?: string; timeoutMs?: number } = {},
  ) {
    try {
      const result = await this.sandbox.commands.run(command, {
        cwd: options.cwd ?? this.root,
        timeoutMs: options.timeoutMs ?? 30_000,
      });
      return {
        exitCode: result.exitCode,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      if (error instanceof CommandExitError) {
        return {
          exitCode: error.exitCode,
          stdout: error.stdout ?? "",
          stderr: error.stderr ?? error.message,
        };
      }
      throw error;
    }
  }

  async readFile(filePath: string) {
    return this.sandbox.files.read(this.resolve(filePath));
  }

  async writeFile(filePath: string, content: string) {
    await this.sandbox.files.write(this.resolve(filePath), content);
  }

  getHost(port: number) {
    return this.sandbox.getHost(port);
  }

  async start(command: string, cwd = this.root) {
    await this.sandbox.commands.run(command, {
      cwd,
      background: true,
      timeoutMs: 30_000,
    });
  }

  private resolve(filePath: string) {
    const resolved = path.posix.resolve(this.root, filePath);
    if (resolved === this.root || !resolved.startsWith(`${this.root}/`)) {
      throw new Error(
        "Invalid file path: Path must remain inside the sandbox project.",
      );
    }
    return resolved;
  }
}

export async function createAgentWorkspace(
  existingSandboxId?: string | null,
): Promise<{
  workspace: AgentWorkspace;
  created: boolean;
}> {
  let sandbox: Sandbox;
  if (existingSandboxId) {
    sandbox = await Sandbox.connect(existingSandboxId, {
      timeoutMs: SANDBOX_TIMEOUT_MS,
    });
    await sandbox.setTimeout(SANDBOX_TIMEOUT_MS);
    return { workspace: new E2BWorkspace(sandbox), created: false };
  }

  sandbox = await Sandbox.create({ timeoutMs: SANDBOX_TIMEOUT_MS });
  const workspace = new E2BWorkspace(sandbox);
  const setup = await workspace.run(`mkdir -p ${PROJECT_ROOT}`, {
    cwd: "/home/user",
    timeoutMs: 10_000,
  });
  if (setup.exitCode !== 0) {
    throw new Error(
      `Could not initialize the E2B project directory: ${setup.stderr}`,
    );
  }
  return { workspace, created: true };
}

export async function startProjectPreview(workspace: AgentWorkspace): Promise<{
  url: string;
  port: number;
}> {
  const inspect = await workspace.run(
    "find . -maxdepth 12 -type f \\( -name package.json -o -name index.html -o -path '*/src/main.js' -o -path '*/src/main.jsx' -o -path '*/src/main.ts' -o -path '*/src/main.tsx' -o -path '*/src/index.js' -o -path '*/src/index.jsx' -o -path '*/src/index.ts' -o -path '*/src/index.tsx' -o -path '*/src/App.js' -o -path '*/src/App.jsx' -o -path '*/src/App.ts' -o -path '*/src/App.tsx' \\) -not -path '*/node_modules/*' -not -path '*/.git/*' -print | sort | head -100",
  );
  const paths = inspect.stdout
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
  let packagePath = paths.find((item) => item.endsWith("package.json"));
  let htmlPath = paths.find((item) => item.endsWith("index.html"));
  const sourceEntry = paths.find((item) =>
    /\/src\/(main|index)\.(js|jsx|ts|tsx)$/.test(item),
  );
  const appComponent = paths.find((item) =>
    /\/src\/App\.(js|jsx|ts|tsx)$/.test(item),
  );
  let cwd = workspace.root;
  let command: string | undefined;

  console.log("[Preview] All detected paths:", paths);
  console.log("[Preview] Selected package:", packagePath);
  console.log("[Preview] Selected HTML:", htmlPath);
  console.log("[Preview] Selected source:", sourceEntry);

  // Some lightweight prompts produce only React source files. Add the minimal
  // Vite shell in the same generated app folder so those files can be previewed.
  if (!packagePath && (sourceEntry || appComponent)) {
    const representative = sourceEntry ?? appComponent!;
    const sourceIndex = representative.lastIndexOf("/src/");
    const appRoot =
      sourceIndex >= 0 ? representative.slice(0, sourceIndex) : ".";
    const packageRelativePath =
      appRoot === "." ? "package.json" : `${appRoot}/package.json`;
    const htmlRelativePath =
      appRoot === "." ? "index.html" : `${appRoot}/index.html`;
    const entryRelativePath = sourceEntry
      ? `/${sourceEntry.replace(/^\.\//, "")}`
      : appRoot === "."
        ? "/src/main.jsx"
        : `/${appRoot}/src/main.jsx`;

    await workspace.writeFile(
      packageRelativePath,
      JSON.stringify(
        {
          name: "generated-react-preview",
          private: true,
          version: "1.0.0",
          type: "module",
          scripts: { dev: "vite --host 0.0.0.0", build: "vite build" },
          dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
          devDependencies: { vite: "^6.0.0" },
        },
        null,
        2,
      ),
    );

    if (!sourceEntry && appComponent) {
      await workspace.writeFile(
        `${appRoot === "." ? "" : `${appRoot}/`}src/main.jsx`,
        `import React from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "./App";\n\ncreateRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);\n`,
      );
    }
    const matchingHtml = paths.some(
      (item) => item === `./${htmlRelativePath}` || item === htmlRelativePath,
    );
    if (!matchingHtml) {
      await workspace.writeFile(
        htmlRelativePath,
        `<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>Project preview</title></head><body><div id="root"></div><script type="module" src="${entryRelativePath}"></script></body></html>`,
      );
    }
    packagePath = `./${packageRelativePath}`;
    htmlPath = `./${htmlRelativePath}`;
  }

  if (packagePath) {
    cwd = path.posix.dirname(path.posix.join(workspace.root, packagePath));
    let packageJson: {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    try {
      packageJson = JSON.parse(await workspace.readFile(packagePath));
    } catch {
      throw new Error(`Could not read generated ${packagePath}.`);
    }

    const allDependencies = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    };
    const bunLock =
      (
        await workspace.run("test -f bun.lockb -o -f bun.lock && echo yes", {
          cwd,
        })
      ).stdout.trim() === "yes";
    const runtime =
      bunLock && (await workspace.run("command -v bun", { cwd })).exitCode === 0
        ? "bun"
        : "npm";
    const install = await workspace.run(
      `if [ ! -d node_modules ]; then ${runtime === "bun" ? "bun install" : "npm install"}; fi`,
      { cwd, timeoutMs: 180_000 },
    );
    if (install.exitCode !== 0) {
      throw new Error(
        `Dependency installation failed: ${(install.stderr || install.stdout).slice(-1_000)}`,
      );
    }

    const devScript = packageJson.scripts?.dev;
    const startScript = packageJson.scripts?.start;
    if (devScript) {
      const args = allDependencies.next
        ? "--hostname 0.0.0.0 --port"
        : "--host 0.0.0.0 --port";
      command =
        runtime === "bun"
          ? `bun run dev -- ${args} ${PREVIEW_PORT}`
          : `npm run dev -- ${args} ${PREVIEW_PORT}`;
    } else if (startScript) {
      command =
        runtime === "bun"
          ? `PORT=${PREVIEW_PORT} bun run start`
          : `PORT=${PREVIEW_PORT} HOST=0.0.0.0 npm run start`;
    } else if (allDependencies.vite) {
      command =
        runtime === "bun"
          ? `bunx vite --host 0.0.0.0 --port ${PREVIEW_PORT}`
          : `npx vite --host 0.0.0.0 --port ${PREVIEW_PORT}`;
    }
  }

  if (!command && htmlPath) {
    cwd = path.posix.dirname(path.posix.join(workspace.root, htmlPath));
    command = `python3 -m http.server ${PREVIEW_PORT} --bind 0.0.0.0`;
  }
  if (!command) {
    const files = await workspace.run(
      "find . -maxdepth 8 -type f -not -path '*/node_modules/*' -not -path '*/.git/*' -print | sort | head -50",
    );
    const fileList = files.stdout.trim();
    throw new Error(
      fileList
        ? `Generated files were found, but no runnable entry point or package script was detected. Files: ${fileList.slice(0, 1_200)}`
        : "The sandbox project is empty. The agent did not write project files into its workspace.",
    );
  }

  const url = `https://${workspace.getHost(PREVIEW_PORT)}`;
  try {
    const existing = await fetch(url, { signal: AbortSignal.timeout(2_000) });
    if (existing.ok || existing.status < 500)
      return { url, port: PREVIEW_PORT };
  } catch {
    // Start the preview below when no server is listening yet.
  }

  await workspace.start(command, cwd);

  const diagnostics = await workspace.run(
    `echo "=== PREVIEW DIAGNOSTICS ===";
   echo "Working directory: $(pwd)";
   echo "Python: $(command -v python3 || echo missing)";
   echo "Processes:";
   ps aux | grep -E 'http.server|vite|react-scripts' | grep -v grep || true;
   echo "Local HTTP response:";
   curl -i --max-time 5 http://127.0.0.1:${PREVIEW_PORT}/ || true`,
    { cwd },
  );

  console.log("[Preview] Local server diagnostics:", diagnostics);

  const deadline = Date.now() + 60_000;
  let lastError = "The preview server did not respond.";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3_000) });
      if (response.ok || response.status < 500)
        return { url, port: PREVIEW_PORT };
      lastError = `Preview returned HTTP ${response.status}.`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`Preview server did not become ready: ${lastError}`);
}
