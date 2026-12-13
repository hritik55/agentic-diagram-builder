import { tool } from "ai";
import { z } from "zod";

const updateFields = z.object({
  X: z.number().nullable(),
  Y: z.number().nullable(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  text: z.string().nullable(),
  fontSize: z.number().nullable(),
  textAlign: z.enum(["left", "center", "right"]).nullable(),
  strokeColor: z.string().nullable(),
  backgroundColor: z.string().nullable(),
  fillStyle: z.enum(["solid", "hachure", "cross-hatch"]).nullable(),
  strokeWidth: z.number().nullable(),
  roughness: z.number().nullable(),
  opacity: z.number().nullable(),
});

export const updateElements = tool({
  description:
    "Update an existing element on the canvas by id. Pass null for every field you do not want to update. ",
  inputSchema: z.object({
    updates: z.array(z.object({ id: z.string(), fields: updateFields })),
  }),
});
