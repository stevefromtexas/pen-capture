// Typed parts: strokes that come out as typed text in the letter's PDF instead of handwriting.
// Select the strokes, tap "Typed…", and enter what they say. The game's playback still writes
// them out; only the PDF sets them in type.

import type { Command } from "./history";
import { takeId, type Project, type TypedPart } from "./project";

/** The typed parts that share a stroke with the selection, in the project's order. */
export function partsIn(p: Project, selected: Set<number>): TypedPart[] {
  return p.typed.filter((t) => t.strokes.some((id) => selected.has(id)));
}

/** Deletes these parts, last first, so each recorded index is right when it's undone. */
function deleteParts(p: Project, parts: TypedPart[]): Command[] {
  return parts
    .map((part) => ({ part, index: p.typed.indexOf(part) }))
    .sort((a, b) => b.index - a.index)
    .map(({ part, index }) => ({ type: "deleteTyped" as const, part: { ...part, strokes: [...part.strokes] }, index }));
}

/**
 * Marks the selected strokes as one typed part saying `text`. A selection that already
 * touches a part updates it (its strokes become the selection); several parts merge into the
 * first. Empty `text` removes them instead. Null if there's nothing to do.
 */
export function markTyped(p: Project, selected: Set<number>, text: string): Command | null {
  const strokes = p.strokes.filter((s) => selected.has(s.id)).map((s) => s.id);
  const words = text.trim();
  if (!words) return unmarkTyped(p, selected);
  if (!strokes.length) return null;
  const [keep, ...rest] = partsIn(p, selected);
  if (!keep) return { type: "addTyped", part: { id: takeId(p), strokes, text: words } };
  const commands: Command[] = deleteParts(p, rest);
  commands.push({ type: "changeTyped", before: { ...keep, strokes: [...keep.strokes] }, after: { ...keep, strokes, text: words } });
  return commands.length === 1 ? commands[0] : { type: "batch", commands };
}

/** Takes the typed parts touching the selection back to handwriting. Null if there are none. */
export function unmarkTyped(p: Project, selected: Set<number>): Command | null {
  const commands = deleteParts(p, partsIn(p, selected));
  if (!commands.length) return null;
  return commands.length === 1 ? commands[0] : { type: "batch", commands };
}
