import { tools } from "../core/tools/tool-registry";

export const subAgentTools = tools; // All agents currently have access to the same tools. Depth validation prevents delegation beyond Level 4.
