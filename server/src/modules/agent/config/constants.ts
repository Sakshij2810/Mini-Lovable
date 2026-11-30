// ======================================================================================================================================================================
// 1. TYPES AND CONFIGURATION
// ======================================================================================================================================================================

export const MAX_AGENT_DEPTH = 4; // Maximum hierarchy depth.
export const MAX_AGENT_TURNS = 30; // Maximum LLM/tool-execution iterations per agent.
export const MODEL_CONTEXT_WINDOW_TOKENS = 131_072;
export const SUMMARIZATION_THRESHOLD_RATIO = 0.8;
export const MAX_CONTEXT_TOKENS = Math.floor(
  MODEL_CONTEXT_WINDOW_TOKENS * SUMMARIZATION_THRESHOLD_RATIO,
);
// Keep the latest request and a small window of exact tool exchanges after compaction.
export const RECENT_CONTEXT_TOKENS = 8_000;
export const MAX_SUMMARY_INPUT_TOKENS = 3_500;
export const MAX_SUMMARY_TOKENS = 800;
export const SUMMARY_START = "\n\n<conversation_summary>\n";
export const SUMMARY_END = "\n</conversation_summary>";
