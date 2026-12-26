import { tool } from "ai";
import { z } from "zod";

export const queryCanvas = tool({
  description:
    "Read the current contents of the canvas. Call this when you need to know what elements are currently on the canvas, including their ids, types, positions, and sizes.",
  inputSchema: z.object({}),
});
