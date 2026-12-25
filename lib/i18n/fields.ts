/**
 * The record fields a visitor reads that can be translated, by record type.
 *
 * Page blocks need no list like this — their schema tags them (lib/i18n/sections.ts). Records do:
 * these are the columns the language pages swap, the studio's Translations screen lists and
 * the data script fills. A person's NAME is never here, nor anything that is a proper name; a person's
 * designation and department are, because together they are the role the page states.
 */
export const RECORD_FIELDS = {
  person: ["designation", "department"],
  researchArea: ["title", "summary"],
  project: ["title", "tagline", "summary"],
  post: ["title", "subtitle", "excerpt"],
  event: ["title", "subtitle", "summary"],
  eventSession: ["title", "detail"],
  eventSpeaker: ["role"],
  projectMember: ["role"],
  craft: ["name", "summary"],
  craftRegion: ["name"],
  galleryAlbum: ["title", "description"],
  navigationItem: ["label"],
  page: ["title", "seoTitle", "seoDescription"]
} as const satisfies Record<string, readonly string[]>;

/** A news article's own page: its card's fields and the wording a search result or a share shows, all translated or none. */
export const POST_PAGE_FIELDS = [...RECORD_FIELDS.post, "seoTitle", "seoDescription"] as const;

export type TranslatableRecord = keyof typeof RECORD_FIELDS;
