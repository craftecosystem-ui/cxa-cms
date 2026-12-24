const SCRIPT_EM: ReadonlyArray<readonly [number, number, number]> = [
  [0x0900, 0x097f, 0.62],
  [0x0980, 0x09ff, 0.62],
  [0x0a00, 0x0a7f, 0.6],
  [0x0a80, 0x0aff, 0.58],
  [0x0b00, 0x0b7f, 0.66],
  [0x0b80, 0x0bff, 0.74],
  [0x0c00, 0x0c7f, 0.68],
  [0x0c80, 0x0cff, 0.68],
  [0x0d00, 0x0d7f, 0.74],
  [0x0600, 0x06ff, 0.46],
  [0x0750, 0x077f, 0.46],
  [0x08a0, 0x08ff, 0.46],
  [0xfb50, 0xfdff, 0.46],
  [0xfe70, 0xfeff, 0.46],
  [0x1c50, 0x1c7f, 0.6],
  [0xaae0, 0xaaff, 0.56],
  [0xabc0, 0xabff, 0.56]
];

const ZERO = /[\p{Mn}\p{Me}\p{Cf}]/u;
const SPACING_MARK = /\p{Mc}/u;
const LATIN = /[A-Za-z\u00c0-\u024f]/;
const DIGIT = /\p{Nd}/u;

function em(char: string): number {
  if (char === " ") return 0.26;
  if (ZERO.test(char)) return 0;
  if (SPACING_MARK.test(char)) return 0.28;
  if (LATIN.test(char)) return 0.7;
  if (DIGIT.test(char)) return 0.6;
  const code = char.codePointAt(0) ?? 0;
  for (const [from, to, width] of SCRIPT_EM) if (code >= from && code <= to) return width;
  return /\p{L}/u.test(char) ? 0.62 : 0.32;
}

export function advance(text: string): number {
  let total = 0;
  for (const char of text) total += em(char);
  return total;
}
