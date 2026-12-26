import { addElements } from "./tools/add-elements";
import { removeElements } from "./tools/remove-elements";
import { updateElements } from "./tools/update-elements";
import { queryCanvas } from "./tools//query-canvas";
import { makeSearchWebTool } from "./tools/search-web";

export interface ToolEnv {
  TAVILY_API_KEY?: string;
}

export function buildTools(env: ToolEnv = {}) {
  return {
    addElements,
    removeElements,
    updateElements,
    queryCanvas,
    searchWeb: makeSearchWebTool(env.TAVILY_API_KEY ?? ""),
  };
}
