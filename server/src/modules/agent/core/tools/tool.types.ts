export type SubAgentRunner = (
  task: string,
  currentDepth: number,
  workspaceRoot: string,
  onProgress?: import("../../run/agent-run.types").EmitAgentProgress,
) => Promise<string>;
