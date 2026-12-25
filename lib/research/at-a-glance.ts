import { parseRichText, richTextToPlainText, type RichTextDoc, type RichTextNode } from "@/lib/richtext";

export const AT_A_GLANCE_HEADING = "At a glance";

export interface GlanceFact {
  label: string;
  value: string;
}

export interface AtAGlance {
  note: string | null;
  facts: GlanceFact[];
}

export interface AreaBody {
  body: RichTextDoc | null;
  glance: AtAGlance | null;
}

const FACT = /^([^:\n]{1,48}):\s+(\S.*)$/;

function lineOf(node: RichTextNode): string {
  return richTextToPlainText(node).replace(/\s+/g, " ").trim();
}

function isGlanceHeading(node: RichTextNode): boolean {
  return node.type === "heading" && lineOf(node).toLowerCase() === AT_A_GLANCE_HEADING.toLowerCase();
}

function linesOf(nodes: readonly RichTextNode[]): string[] | null {
  const lines: string[] = [];
  for (const node of nodes) {
    if (node.type === "paragraph") {
      const text = lineOf(node);
      if (text) lines.push(text);
      continue;
    }
    if (node.type === "bulletList" || node.type === "orderedList") {
      for (const item of node.content ?? []) {
        const only = item.content?.length === 1 ? item.content[0] : undefined;
        if (item.type !== "listItem" || !only || only.type !== "paragraph") return null;
        const text = lineOf(only);
        if (text) lines.push(text);
      }
      continue;
    }
    return null;
  }
  return lines;
}

export function readAreaBody(value: unknown): AreaBody {
  const doc = parseRichText(value);
  if (!doc) return { body: null, glance: null };
  const start = doc.content.findIndex(isGlanceHeading);
  if (start < 0) return { body: doc, glance: null };
  const next = doc.content.findIndex((node, index) => index > start && node.type === "heading");
  const end = next < 0 ? doc.content.length : next;

  const lines = linesOf(doc.content.slice(start + 1, end));
  const first = lines?.[0];
  if (!lines || first === undefined) return { body: doc, glance: null };
  const note = FACT.test(first) ? null : first;
  const matches = (note === null ? lines : lines.slice(1)).map((line) => FACT.exec(line));
  if (matches.length === 0) return { body: doc, glance: null };
  const facts: GlanceFact[] = [];
  for (const match of matches) {
    const label = match?.[1]?.trim();
    const value = match?.[2]?.trim();
    if (!label || !value) return { body: doc, glance: null };
    facts.push({ label, value });
  }
  return {
    body: { ...doc, content: [...doc.content.slice(0, start), ...doc.content.slice(end)] },
    glance: { note, facts }
  };
}
