// ======================================================================================================================================================================
// 2. TOOL DEFINITIONS
// ======================================================================================================================================================================

import type { ChatFunctionTool } from "../llm/llm.types";

export const tools: ChatFunctionTool[] = [
  // ----------------------------------------------------------
  // Tool 1: Get Weather
  // ----------------------------------------------------------
  {
    type: "function",
    function: {
      name: "get_weather",
      description:
        "Get current weather for a named city. Returns the resolved city and country, current weather measurements, an Open-Meteo weather code, and local observation time. It does not return a forecast.",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            description: "Name of the City.",
          },
        },
        required: ["city"],
      },
    },
  },

  // ----------------------------------------------------------
  // Tool 2: Bash
  // ----------------------------------------------------------
  {
    type: "function",
    function: {
      name: "bash",
      description:
        "Run one shell command in the current workspace. Use for targeted file inspection, search, and development commands. Commands can modify workspace files. Execution times out after 30 seconds. Returned stdout is limited to 4,000 characters and stderr to 1,000 characters; when shortened, the full output is saved under server/temp and its path is included. Prefer write_file for creating or replacing complete file contents.",
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description:
              "This is the command which bash tool will perform for you.",
          },
        },
        required: ["command"],
      },
    },
  },

  // ----------------------------------------------------------
  // Tool 3: Write file
  // ----------------------------------------------------------
  {
    type: "function",
    function: {
      name: "write_file",
      description:
        "Create a new file or overwrite an existing file with the provided content. Automatically creates missing parent directories. Paths must be relative to the current workspace root. Use this tool when creating or replacing file contents.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "File path relative to the project directory.",
          },
          content: {
            type: "string",
            description: "Complete file content.",
          },
        },
        required: ["path", "content"],
      },
    },
  },

  // ----------------------------------------------------------
  // Tool 3: Delegate to Sub-Agent
  // ----------------------------------------------------------
  {
    type: "function",
    function: {
      name: "delegate_to_sub_agent",
      description:
        "Assign one bounded, independent task to a child agent. The child starts with a fresh conversation, receives only the assigned task, and uses the same workspace and tool set. Its result is returned to the parent as this tool's result. Calls are handled sequentially, so do not assume parallel execution. Include necessary paths, constraints, expected deliverables, and what the parent needs reported. Avoid tasks that overlap with other file edits.",
      parameters: {
        type: "object",
        properties: {
          task: {
            type: "string",
            description: "The specific task assigned to the sub-agent.",
          },
        },
        required: ["task"],
      },
    },
  },
];
