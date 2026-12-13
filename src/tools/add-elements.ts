import { tool } from "ai";
import { z } from "zod";
import { elementSchema } from "./elementSchema";

export const addElements = tool({
  // inputExamples: [
  //   {
  //     elements: [
  //       {
  //         id: "rect-1",
  //         type: "rectangle",
  //         x: 100,
  //         y: 100,
  //         width: 200,
  //         height: 100,
  //         strokeColor: "#ff0000",
  //         backgroundColor: "#00ff00",
  //       },
  //       {
  //         id: "text-1",
  //         type: "text",
  //         x: 150,
  //         y: 150,
  //         width: 100,
  //         height: 50,
  //         text: "Hello World",
  //       },
  //     ],
  //   },
  // ],
  description: `Add new elements to the canvas. Each new element needs an id, type, position, and size.`,
  inputSchema: z.object({
    elements: z.array(elementSchema),
  }),
  strict: true,
});
