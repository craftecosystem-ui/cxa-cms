import type { Plural } from "@/lib/i18n/format";

/**
 * A translation of an English message area: the same keys, every leaf a string or a one/other pair.
 * Typing `hi` and `bn` against `en` this way is what keeps the three dictionaries in step — a key
 * added in English and missed in either translation fails the typecheck.
 */
export type Translation<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends Plural ? Plural : Translation<T[K]>;
};
