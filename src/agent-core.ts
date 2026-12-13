import {
  generateText,
  streamText,
  stepCountIs,
  type LanguageModel,
  type LanguageModelUsage,
  type ModelMessage,
} from "ai";
import { buildTools } from "./tools";
import { SYSTEM_PROMPT } from "./system-prompt";
import { serializeCanvasState } from "./context/canvas-state";

interface AgentArgs {
  model: LanguageModel;
  messages: ModelMessage[];
  system?: string;
  canvasState?: any[];
  maxSteps?: number;
  onFinish?: (event: {
    totalUsage: LanguageModelUsage;
  }) => void | Promise<void>;
}

function buildSystem(base: string, canvasState: unknown[] | undefined): string {
  return `${base}\n\n# Current canvas state\n\n${serializeCanvasState(canvasState ?? [])}`;
}

export function streamAgent({
  model,
  messages,
  canvasState,
  system,
  maxSteps = 5,
  onFinish,
}: AgentArgs) {
  return streamText({
    model,
    system: buildSystem(system, canvasState),
    messages,
    tools: buildTools(),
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
}: AgentArgs) {
  const result = await generateText({
    model,
    system: buildSystem(system, canvasState),
    messages,
    tools,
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
