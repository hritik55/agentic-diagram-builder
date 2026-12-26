import {
  generateText,
  streamText,
  stepCountIs,
  type LanguageModel,
  type LanguageModelUsage,
  type ModelMessage,
} from "ai";
import { buildTools, type ToolEnv } from "./tools";
import { SYSTEM_PROMPT } from "./system-prompt";
import { serializeCanvasState } from "./context/canvas-state";

interface AgentArgs {
  model: LanguageModel;
  messages: ModelMessage[];
  system?: string;
  canvasState?: any[];
  maxSteps?: number;
  toolSet?: ReturnType<typeof buildTools>;
  onFinish?: (event: {
    totalUsage: LanguageModelUsage;
  }) => void | Promise<void>;
  env?: ToolEnv;
}

function buildSystem(base: string, canvasState: any[] | undefined): string {
  return `${base}\n\n# Current canvas state\n\n${serializeCanvasState(canvasState ?? [])}`;
}

export function streamAgent({
  model,
  messages,
  system = SYSTEM_PROMPT,
  maxSteps = 5,
  onFinish,
  env = {},
}: AgentArgs) {
  return streamText({
    model,
    system,
    messages,
    tools: buildTools(env),
    stopWhen: stepCountIs(maxSteps),
    onFinish,
  });
}

export async function runAgent({
  model,
  messages,
  canvasState,
  system = SYSTEM_PROMPT,
  maxSteps = 5,
  toolSet,
  env,
}: AgentArgs) {
  const result = await generateText({
    model,
    system: buildSystem(system, canvasState),
    messages,
    tools: toolSet ?? buildTools(env),
    stopWhen: stepCountIs(maxSteps),
  });
  return {
    text: result.text,
    elements: extractElements(result.steps, canvasState ?? []),
    steps: result.steps,
  };
}

interface StepLike {
  toolResults?: { toolName: string; output: unknown }[];
}

export function extractElements(steps: StepLike[], initial: any[] = []): any[] {
  let canvas = [...initial];

  for (const step of steps) {
    for (const toolResult of step.toolResults ?? []) {
      if (toolResult.toolName === "generateDiagram") {
        const output = toolResult.output as any;
        if (Array.isArray(output)) {
          canvas = [...output];
        }
      } else if (toolResult.toolName === "modifyDiagram") {
        const output = toolResult.output as any;
        if (typeof output?.elementId === "string" && output.updates) {
          const target = canvas.find((el) => el.id === output.elementId);
          if (target) Object.assign(target, output.updates);
        }
      }
    }
  }

  return canvas;
}
