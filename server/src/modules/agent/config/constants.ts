// ======================================================================================================================================================================
// 1. TYPES AND CONFIGURATION
// ======================================================================================================================================================================

export const MAX_AGENT_DEPTH = 4; // Maximum hierarchy depth.
export const MAX_AGENT_TURNS = 30; // Maximum LLM/tool-execution iterations per agent.
export const MAX_CONTEXT_TOKENS = 3_000; // Trigger compaction when estimated history exceeds this value.
export const TARGET_CONTEXT_TOKENS = 2_000; // Try to reduce history to this size after compaction.
export const MIN_RECENT_GROUPS = 4; // Always preserve the latest four interaction groups.
export const MAX_SUMMARY_INPUT_TOKENS = 3_500;
export const MAX_SUMMARY_TOKENS = 800;
export const SUMMARY_START = "\n\n<conversation_summary>\n";
export const SUMMARY_END = "\n</conversation_summary>";
