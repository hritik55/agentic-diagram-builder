import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { Eval } from "braintrust";
import { createOpenAI } from "@ai-sdk/openai";

import { runAgent } from "../src/agent-core";
import { buildMessages } from "./buildMessage";
import { schemaScorer } from "./scorers/schema";
import { labelKeywordScorer } from "./scorers/labelKeywords";

config({ path: ".dev.vars" });

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const testCases = JSON.parse(
  readFileSync(join("evals", "datasets", "golden_data.json"), "utf-8"),
);

Eval<any, any, any>("Diagram Agent", {
  data: () =>
    testCases.map((tc) => ({
      input: tc,
      expected: tc,
      metadata: { id: tc.id, difficulty: tc.difficulty, category: tc.category },
    })),
  task: async (tc) => {
    const result = await runAgent({
      model: openai("gpt-5.4-mini"),
      messages: buildMessages(tc),
    });
    return { text: result.text, elements: result.elements };
  },
  scores: [schemaScorer, labelKeywordScorer],
});
