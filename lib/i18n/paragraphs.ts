/**
 * A paragraph's words as a translation table writes them: the text as it reads, a bold run as
 * `**words**`, a linked run as `[words](href)` (`[**words**](href)` when it is both) and a line break
 * as `<br>`.
 *
 * A link or a bold phrase in mid-sentence splits a paragraph into text nodes, and a language whose verb
 * comes last cannot be translated a node at a time. Written this way the paragraph is translated whole,
 * and the translation puts each run where its own grammar does (scripts/translate-content-2026-12-24.ts).
 * Only those marks and breaks have this form: `paragraphMarkup` answers null for a block with any other
 * mark or node, whose own words hold the form's characters, whose link address has a bracket or a space,
 * or that links one address twice with different settings.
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

const TOKEN = /\[(\*\*)?([^[\]*]+?)(\*\*)?\]\(([^()\s]+)\)|\*\*([^*[\]]+)\*\*|<br>/g;
const SYNTAX = /\[|\]|\*\*|<br>/;
const ADDRESS = /^[^()\s]+$/;

interface Run {
  bold: unknown;
  link: Mark | null;
}

/** The run's marks, when they are no more than one bold and one link; undefined for anything else. */
function runOf(node: Inline): Run | undefined {
  const marks = Array.isArray(node.marks) ? (node.marks as Mark[]) : [];
  let bold: unknown = null;
  let link: Mark | null = null;
  for (const mark of marks) {
    if (mark?.type === "bold" && bold === null) bold = mark;
    else if (mark?.type === "link" && link === null && typeof mark.attrs?.href === "string" && mark.attrs.href) link = mark;
    else return undefined;
  }
  return { bold, link };
}

function inlineNodes(content: unknown): Inline[] | null {
  if (!Array.isArray(content) || content.length === 0) return null;
  const links = new Map<string, string>();
  for (const node of content) {
    if (!node || typeof node !== "object") return null;
    const inline = node as Inline;
    if (inline.type === "hardBreak") continue;
    if (inline.type !== "text" || typeof inline.text !== "string" || SYNTAX.test(inline.text)) return null;
    const run = runOf(inline);
    if (run === undefined) return null;
    if ((run.bold !== null || run.link !== null) && inline.text.includes("*")) return null;
    if (run.link) {
      const href = run.link.attrs?.href as string;
      const settings = JSON.stringify(run.link.attrs);
      if (!ADDRESS.test(href) || (links.get(href) ?? settings) !== settings) return null;
      links.set(href, settings);
    }
  }
  return content as Inline[];
}

function plainRun(node: Inline): boolean {
  const run = runOf(node);
  return node.type === "text" && run !== undefined && run.bold === null && run.link === null;
}

/**
 * The block's words in the table's form, or null when the block has anything else in it, or has neither
 * a mark nor a break: its text nodes are already matched one by one.
 */
export function paragraphMarkup(content: unknown): string | null {
  const nodes = inlineNodes(content);
  if (!nodes || nodes.every(plainRun)) return null;
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "<br>";
      const run = runOf(node) as Run;
      const words = run.bold === null ? (node.text as string) : `**${node.text as string}**`;
      return run.link ? `[${words}](${run.link.attrs?.href as string})` : words;
    })
    .join("");
}

/** Whether a string is written in the table's form at all. */
export function hasMarkup(text: string): boolean {
  return SYNTAX.test(text);
}

/**
 * Whether a string is a marked paragraph in the table's form, rather than words that hold one of its
 * characters themselves, such as an editor's bracket in a quotation, which are looked up as they read.
 */
export function isMarkup(text: string): boolean {
  return hasMarkup(text) && !shape(text).stray;
}

function shape(markup: string): { links: string[]; bold: number; breaks: number; stray: boolean } {
  const links: string[] = [];
  let bold = 0;
  let breaks = 0;
  for (const match of markup.matchAll(TOKEN)) {
    if (match[4] !== undefined) {
      links.push(match[4]);
      if (match[1] !== undefined || match[3] !== undefined) bold += 1;
    } else if (match[5] !== undefined) bold += 1;
    else breaks += 1;
  }
  return { links: links.sort(), bold, breaks, stray: SYNTAX.test(markup.replace(TOKEN, "")) };
}

/**
 * Whether a translation marks what its English marks: the same addresses linked, each as often, as many
 * bold runs and line breaks, and nothing of the form left unmatched.
 */
export function sameMarkup(english: string, translation: string): boolean {
  const want = shape(english);
  const given = shape(translation);
  return (
    !given.stray &&
    want.bold === given.bold &&
    want.breaks === given.breaks &&
    want.links.length === given.links.length &&
    want.links.every((href, index) => href === given.links[index])
  );
}

/**
 * The block's content rebuilt from a translation of its markup: plain runs, bold runs and links
 * carrying the English's own marks (a link's target and rel included), and its own line breaks. Null
 * when the translation does not mark what the English marks.
 */
export function fromParagraphMarkup(content: unknown, translation: string): unknown[] | null {
  const nodes = inlineNodes(content);
  const english = paragraphMarkup(content);
  if (!nodes || english === null || !sameMarkup(english, translation)) return null;
  const links = new Map<string, Mark>();
  let boldMark: unknown = { type: "bold" };
  let lineBreak: unknown = { type: "hardBreak" };
  for (const node of nodes) {
    if (node.type === "hardBreak") {
      lineBreak = node;
      continue;
    }
    const run = runOf(node) as Run;
    if (run.bold !== null) boldMark = run.bold;
    const href = run.link?.attrs?.href as string | undefined;
    if (run.link && href && !links.has(href)) links.set(href, run.link);
  }
  const out: unknown[] = [];
  let at = 0;
  const plain = (text: string): void => {
    if (text) out.push({ type: "text", text });
  };
  for (const match of translation.matchAll(TOKEN)) {
    plain(translation.slice(at, match.index));
    if (match[4] !== undefined) {
      const bold = match[1] !== undefined || match[3] !== undefined;
      out.push({ type: "text", text: match[2], marks: bold ? [boldMark, links.get(match[4])] : [links.get(match[4])] });
    } else if (match[5] !== undefined) {
      out.push({ type: "text", text: match[5], marks: [boldMark] });
    } else {
      out.push(lineBreak);
    }
    at = (match.index ?? 0) + match[0].length;
  }
  plain(translation.slice(at));
  return out.length > 0 ? out : null;
}
