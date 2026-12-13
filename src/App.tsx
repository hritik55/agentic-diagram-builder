import { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useAgent } from "agents/react";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useCallback, useState, useRef, useEffect, useMemo } from "react";
import Canvas from "./components/Canvas";
import ChatPanel from "./components/chat/ChatPanel";
import AuthScreen from "./auth/AuthScreen";
import { useAuth } from "./auth/useAuth";
import type { RateLimitState } from "./rate-limit";
import { serializeCanvasState } from "./context/canvas-state";
import "./App.css";
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  newElementWith,
} from "@excalidraw/excalidraw";

function Workspace({
  userId,
  accessToken,
}: {
  userId: string;
  accessToken: string;
}) {
  const [excalidrawAPI, setExcalidrawAPI] =
    useState<ExcalidrawImperativeAPI | null>(null);
  const excaliDrawAPIRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [rateLimit, setRateLimit] = useState<RateLimitState | undefined>(
    undefined,
  );

  // To check if the DOM is ready
  useEffect(() => {
    excaliDrawAPIRef.current = excalidrawAPI;
  }, [excalidrawAPI]);

  const appliedToolCalls = useRef(new Set());

  const handleApiReady = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawAPI(api);
  }, []);

  // The worker verifies this Supabase JWT before routing to the agent.
  // Keying the Durable Object instance by `userId` ensures the user's token
  // budget and rate limit persist across page reloads.
  const agent = useAgent<RateLimitState>({
    agent: "design-agent",
    name: userId,
    query: { token: accessToken },
    onStateUpdate: (nextState) => {
      setRateLimit(nextState);
    },
  });
  const { messages, sendMessage, status } = useAgentChat({
    agent,
    headers: { Authorization: `Bearer ${accessToken}` },
    onToolCall: async ({ toolCall, addToolOutput }) => {
      const api = excaliDrawAPIRef.current;
      if (!api) {
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: {
            error:
              "canvas not ready. Let the user know to try again in a few seconds.",
          },
        });
        return;
      }

      if (toolCall.toolName === "queryCanvas") {
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: {
            summary: serializeCanvasState(api.getSceneElements() as any),
          },
        });
        return;
      }

      if (toolCall.toolName === "addElements") {
        const { elements } = toolCall.input as any;

        const cleaned = elements.map(stripNulls);
        const newOnes = convertToExcalidrawElements(cleaned, {
          regenerateIds: false,
        });
        const next = [...api.getSceneElements(), ...newOnes];
        api.updateScene({
          elements: next,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        api.scrollToContent(next, { fitToContent: true });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: {
            added: newOnes.length,
          },
        });
        return;
      }

      if (toolCall.toolName === "updateElements") {
        const { updates } = toolCall.input as any;
        const byId = new Map(
          updates.map((update) => [update.id, stripNulls(update.fields)]),
        );
        const next = api.getSceneElements().map((el) => {
          const fields = byId.get(el.id);
          return fields && Object.keys(fields).length > 0
            ? newElementWith(el, fields)
            : el;
        });

        api.updateScene({
          elements: next,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: {
            updated: byId.size,
          },
        });
        return;
      }

      if (toolCall.toolName === "removeElements") {
        const { ids } = toolCall.input as any;
        const remove = new Set(ids);
        const next = api.getSceneElements().filter((el) => !remove.has(el.id));
        api.updateScene({
          elements: next,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: { removed: remove.size },
        });
      }
    },
  });

  const sendWithCanvas = useMemo(
    () => (msg: { role: "user"; parts: { type: "text"; text: string }[] }) => {
      const elements = excalidrawAPI?.getSceneElements() ?? [];
      sendMessage({
        ...msg,
        parts: [
          ...msg.parts,
          { type: "data-canvas-state", data: { elements } },
        ],
      });
    },
    [sendMessage, excalidrawAPI],
  );

  // useEffect(() => {
  //   if (!excalidrawAPI) return;
  //   for (const message of messages) {
  //     if (message.role !== "assistant") continue;
  //     for (const part of message.parts ?? []) {
  //       if (
  //         part.type !== "tool-generateDiagram" &&
  //         part.type !== "tool-modifyDiagram"
  //       ) {
  //         continue;
  //       }
  //       if (part.state !== "output-available") continue;

  //       if (appliedToolCalls.current.has(part.toolCallId)) continue;

  //       if (part.type === "tool-generateDiagram") {
  //         appliedToolCalls.current.add(part.toolCallId);
  //         const output = part.output;
  //         const skeletonElements = output;

  //         if (Array.isArray(skeletonElements) && skeletonElements.length > 0) {
  //           const elements = convertToExcalidrawElements(skeletonElements, {
  //             regenerateIds: false,
  //           });
  //           excalidrawAPI.updateScene({ elements });
  //           excalidrawAPI.scrollToContent(elements, { fitToContent: true });
  //         }
  //       } else if (part.type === "tool-modifyDiagram") {
  //         appliedToolCalls.current.add(part.toolCallId);
  //         const output = part.output as {
  //           elementId: string;
  //           updates?: Record<string, any>;
  //         };

  //         if (output?.elementId && output.updates) {
  //           const current = excalidrawAPI.getSceneElements();
  //           const next = current.map((el) =>
  //             el.id === output.elementId
  //               ? newElementWith(el, output.updates as any)
  //               : el,
  //           ) as any;

  //           excalidrawAPI.updateScene({
  //             elements: next,
  //             captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  //           });
  //         }
  //       }
  //     }
  //   }
  // }, [messages, excalidrawAPI]);

  return (
    <div className={`app ${theme}`}>
      <div className="canvas-container">
        <Canvas onApiReady={handleApiReady} onThemeChange={setTheme} />
      </div>
      <ChatPanel
        messages={messages}
        //sendMessage={sendWithCanvas}
        sendMessage={sendMessage}
        status={status}
        rateLimit={rateLimit ?? agent.state}
      />
    </div>
  );
}

function stripNulls(obj: any) {
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null) {
      out[k] = v;
    }
  }
  return out;
}

export default function App() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-screen">
        <div className="auth-loading">Loading session...</div>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <Workspace userId={session.user.id} accessToken={session.access_token} />
  );
}
