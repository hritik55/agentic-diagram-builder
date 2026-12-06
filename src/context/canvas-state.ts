import type { ExcalidrawElement } from "../schema";

interface ElementLike {
  id?: unknown;
  type?: unknown;
  x?: unknown;
  y?: unknown;
  width?: unknown;
  height?: unknown;
  text?: unknown;
  label?: { text?: unknown };
  startBinding?: { elementId?: unknown };
  endBinding?: { elementId?: unknown };
  containerId?: unknown;
}

function getId(el: ElementLike): string | null {
  return typeof el.id === "string" ? el.id : null;
}

function getType(el: ElementLike): string | null {
  return typeof el.type === "string" ? el.type : null;
}

function getLabel(el: ElementLike): string | null {
  if (typeof el.text === "string" && el.text.trim()) return el.text.trim();
  if (el.label && typeof el.label.text === "string" && el.label.text.trim()) {
    return el.label.text.trim();
  }
  return null;
}

function fmtPos(el: ElementLike): string {
  const x = typeof el.x === "number" ? Math.round(el.x) : null;
  const y = typeof el.y === "number" ? Math.round(el.y) : null;
  const w = typeof el.width === "number" ? Math.round(el.width) : null;
  const h = typeof el.height === "number" ? Math.round(el.height) : null;
  if (x === null || y === null) return "";
  const size = w !== null && h !== null ? ` ${w}x${h}` : "";
  return ` at (${x}, ${y})${size}`;
}

export function serializeCanvasState(elements: ExcalidrawElement[]) {
  if (!elements.length) return "canvas: empty";

  const els = elements as ElementLike[];

  // Map for arrows refering to labels instead of opaque ids
  const refById = new Map<string, string>();
  for (const el of els) {
    const id = getId(el);
    const type = getType(el);
    if (!id || !type) continue;
    const label = getLabel(el);
    refById.set(id, label ? `${id} ("${label}")` : id);
  }

  const consumedTextIds = new Set<string>();
  for (const el of els) {
    const containerId = el.containerId;
    if (typeof containerId === "string") {
      const id = getId(el);
      if (id) consumedTextIds.add(id);
    }
  }

  const lines: string[] = [];
  const counts: Record<string, number> = {};

  for (const el of els) {
    const id = getId(el);
    const type = getType(el);
    if (!id || !type) continue;
    if (consumedTextIds.has(id)) continue;
    counts[type] = (counts[type] ?? 0) + 1;

    if (type === "arrow" || type === "line") {
      const fromId =
        typeof el.startBinding?.elementId === "string"
          ? el.startBinding.elementId
          : null;
      const toId =
        typeof el.endBinding?.elementId === "string"
          ? el.endBinding.elementId
          : null;
      const from = fromId ? (refById.get(fromId) ?? fromId) : "(unbound)";
      const to = toId ? (refById.get(toId) ?? toId) : "(unbound)";
      lines.push(`- ${type} ${id}: ${from} → ${to}${fmtPos(el)}`);
    } else {
      const label = getLabel(el);
      const labelPart = label ? ` "${label}"` : "";
      lines.push(`- ${type} ${id}${labelPart}${fmtPos(el)}`);
    }
  }

  const summary = Object.entries(counts)
    .map(([type, n]) => `${n} ${type}${n === 1 ? "" : "s"}`)
    .join(", ");

  return `Canvas contains ${summary}:\n${lines.join("\n")}`;
}
