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
      description: "Get weather of the City.",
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
        "Execute shell commands in the current workspace. Use this tool to inspect project structure, read and search files, execute scripts, run tests, manage dependencies, and perform development operations. Prefer targeted commands and limit large outputs. For large datasets or directories, inspect relevant portions instead of dumping everything at once. Tool output may be truncated, so retrieve additional information selectively when needed.",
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
        "Delegate an independent task to a sub-agent. The sub-agent will execute the task and return its findings.",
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
