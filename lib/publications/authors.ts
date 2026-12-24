import { parseAuthorLine, type ParsedAuthor } from "@/lib/citation";
import { slugify } from "@/lib/utils";

export interface AuthorEntry<Person> {
  name: string;
  person: Person | null;
}

export interface FullAuthorList<Person> {
  authors: AuthorEntry<Person>[];
  unplaced: Person[];
}

const HONORIFICS = new Set(["prof", "professor", "dr", "mr", "mrs", "ms", "shri", "sri", "smt", "kumari"]);

interface NameKey {
  family: string;
  given: string[];
}

function tokens(text: string): string[] {
  return slugify(text)
    .split("-")
    .filter((token) => token.length > 0 && !HONORIFICS.has(token));
}

function keyOfParsed(author: ParsedAuthor): NameKey {
  const family = tokens(author.family);
  const given = tokens(author.given);
  return { family: family[family.length - 1] ?? "", given: [...given, ...family.slice(0, -1)] };
}

function keyOfName(name: string): NameKey {
  const parts = tokens(name);
  return { family: parts[parts.length - 1] ?? "", given: parts.slice(0, -1) };
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0] ?? 0;
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = previous[j] ?? 0;
      const left = previous[j - 1] ?? 0;
      previous[j] = Math.min(above + 1, left + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return previous[b.length] ?? Math.max(a.length, b.length);
}

function familiesAgree(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  return Math.min(a.length, b.length) >= 5 && distance(a, b) <= 1;
}

function givenAgree(a: string[], b: string[]): boolean {
  const first = a[0];
  const other = b[0];
  if (first === undefined || other === undefined) return true;
  if (first[0] !== other[0]) return false;
  if (first.length > 1 && other.length > 1) return first === other || distance(first, other) <= 1;
  return true;
}

function sameAuthor(author: NameKey, person: NameKey): boolean {
  return familiesAgree(author.family, person.family) && givenAgree(author.given, person.given);
}

function displayName(author: ParsedAuthor): string {
  return author.given ? `${author.given} ${author.family}` : author.family;
}

export function fullAuthorList<Person extends { name: string }>(
  authorLine: string,
  centreAuthors: readonly Person[]
): FullAuthorList<Person> {
  const parsed = parseAuthorLine(authorLine);
  if (parsed.length === 0) {
    return { authors: centreAuthors.map((person) => ({ name: person.name, person })), unplaced: [] };
  }

  const keys = centreAuthors.map((person) => keyOfName(person.name));
  const taken = new Set<number>();
  let cursor = 0;

  const authors = parsed.map((author): AuthorEntry<Person> => {
    const key = keyOfParsed(author);
    let found = -1;
    for (let index = cursor; index < centreAuthors.length && found < 0; index += 1) {
      const candidate = keys[index];
      if (!taken.has(index) && candidate && sameAuthor(key, candidate)) found = index;
    }
    for (let index = 0; index < cursor && found < 0; index += 1) {
      const candidate = keys[index];
      if (!taken.has(index) && candidate && sameAuthor(key, candidate)) found = index;
    }
    const person = found >= 0 ? centreAuthors[found] : undefined;
    if (found >= 0 && person) {
      taken.add(found);
      cursor = Math.max(cursor, found + 1);
      return { name: displayName(author), person };
    }
    return { name: displayName(author), person: null };
  });

  const unplaced = centreAuthors.filter((_, index) => !taken.has(index));
  return { authors, unplaced };
}
