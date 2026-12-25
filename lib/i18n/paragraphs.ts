/**
 * A paragraph's words as a translation table writes them: the text as it reads, with each linked run
 * written `[words](href)`.
 *
 * A link in mid-sentence splits a paragraph into text nodes, and a language whose verb comes last
 * cannot be translated a node at a time. Written this way the paragraph is translated whole, and the
 * translation puts each link where its own grammar does (scripts/translate-content-2026-12-24.ts).
 * Only plain and linked text has this form: `paragraphMarkup` answers null for a block with any other
 * mark, or whose own words hold a square bracket.
 */

interface Inline {
  type?: unknown;
  text?: unknown;
  marks?: unknown;
}

interface Mark {
  type?: unknown;
  attrs?: { href?: unknown };
}

const LINK = /\[([^[\]]+)\]\(([^()\s]+)\)/g;

function hrefOf(node: Inline): string | null | undefined {
  const marks = Array.isArray(node.marks) ? (node.marks as Mark[]) : [];
  if (marks.length === 0) return null;
  const only = marks[0];
  if (marks.length === 1 && only?.type === "link" && typeof only.attrs?.href === "string" && only.attrs.href) {
    return only.attrs.href;
  }
  return undefined;
}

function inlineNodes(content: unknown): Inline[] | null {
  if (!Array.isArray(content) || content.length === 0) return null;
  for (const node of content) {
    if (!node || typeof node !== "object") return null;
    const inline = node as Inline;
    if (inline.type !== "text" || typeof inline.text !== "string" || /[[\]]/.test(inline.text)) return null;
    if (hrefOf(inline) === undefined) return null;
  }
  return content as Inline[];
}

/**
 * The block's words in the table's form, or null when the block is not plain and linked text, or is
 * one unlinked text node: that one is already matched by its own text.
 */
export function paragraphMarkup(content: unknown): string | null {
  const nodes = inlineNodes(content);
  if (!nodes || (nodes.length === 1 && hrefOf(nodes[0] as Inline) === null)) return null;
  return nodes
    .map((node) => {
      const href = hrefOf(node);
      return href ? `[${node.text as string}](${href})` : (node.text as string);
    })
    .join("");
}

/** Each address the markup links, in order. */
export function markupLinks(markup: string): string[] {
  return [...markup.matchAll(LINK)].map((match) => match[2] as string);
}

/** Whether a translation links exactly the addresses its English does, each as often, and nothing else. */
export function sameLinks(english: string, translation: string): boolean {
  if (/[[\]]/.test(translation.replace(LINK, ""))) return false;
  const wanted = markupLinks(english).sort();
  const given = markupLinks(translation).sort();
  return wanted.length === given.length && wanted.every((href, index) => href === given[index]);
}

/**
 * The block's content rebuilt from a translation of its markup: plain runs, and each link carrying the
 * English link's own mark (its target and rel included). Null when the translation does not link the
 * same addresses as the English.
 */
export function fromParagraphMarkup(content: unknown, translation: string): unknown[] | null {
  const nodes = inlineNodes(content);
  const english = paragraphMarkup(content);
  if (!nodes || english === null || !sameLinks(english, translation)) return null;
  const marks = new Map<string, unknown>();
  for (const node of nodes) {
    const href = hrefOf(node);
    if (href && !marks.has(href)) marks.set(href, (node.marks as unknown[])[0]);
  }
  const out: unknown[] = [];
  let at = 0;
  const plain = (text: string): void => {
    if (text) out.push({ type: "text", text });
  };
  for (const match of translation.matchAll(LINK)) {
    plain(translation.slice(at, match.index));
    out.push({ type: "text", text: match[1], marks: [marks.get(match[2] as string)] });
    at = (match.index ?? 0) + match[0].length;
  }
  plain(translation.slice(at));
  return out.length > 0 ? out : null;
}
