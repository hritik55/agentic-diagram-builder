import { tool } from "ai";
import { z } from "zod";

export const removeElements = tool({
  description:
    "Remove elements from the canvas by id. Call queryCanvas first if you don't know the ids of the elements you want to remove.",
  inputSchema: z.object({
    ids: z.array(z.string()),
  }),
});
