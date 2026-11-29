export type SubAgentRunner = (
  task: string,
  currentDepth: number,
) => Promise<string>;
