// ===========================================================================================================================================================================================================================
// 8. TOOL IMPLEMENTATIONS
// ===========================================================================================================================================================================================================================

import { runSubAgent } from "../../../sub-agent/sub-agent";
import { bashTool } from "./bash.tool";
import { getWeather } from "./weather.tool";
import { writeFileTool } from "./write-file.tool";

export const toolImplementors = {
  bash: bashTool,
  write_file: writeFileTool,
  get_weather: getWeather,
  sub_agent: runSubAgent,
};
