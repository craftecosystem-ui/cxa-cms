import type { Plural } from "@/lib/i18n/format";

/**
 * A translation of an English message area: the English keys, every one optional, every leaf a
 * string or a set of plural forms.
 *
 * Partial on purpose. An English key added in one change must not fail the typecheck in every
 * language's file, and `messagesFor()` fills any gap from the English (lib/i18n/messages/index.ts).
 * Completeness is checked instead by `npm run messages-check` (scripts/messages-check.ts), which a
 * served language must pass: it names the language and the key of anything missing, extra, empty,
 * with different placeholders, or with the wrong plural forms.
 */
export type Translation<T> = {
  [K in keyof T]?: T[K] extends string ? string : T[K] extends Plural ? Plural : Translation<T[K]>;
};
