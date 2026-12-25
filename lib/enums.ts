import type { Contract } from "@/prisma/contract.d";

/**
 * The schema's enums as values, for code that names a member (`Role.EDITOR`) or lists them all
 * (`Object.values(ContentStatus)`), the way `@prisma/client` exported them before Prisma 8.
 *
 * Prisma 8 keeps the members in the contract (`db.nativeEnums.public.<Enum>.values`), but the contract is
 * server-only, and client components need these too. So they are written out here, and each one is
 * checked against the contract's value set: a member added to or removed from `prisma/contract.prisma`
 * without changing this file fails the typecheck after `prisma contract emit`.
 */
type ValueSets = Contract["storage"]["namespaces"]["public"]["entries"]["valueSet"];

/** The members of one of the schema's enums, as a string union. */
export type EnumMembers<Name extends keyof ValueSets> = ValueSets[Name]["values"][number];

type Exactly<Name extends keyof ValueSets> = { readonly [Member in EnumMembers<Name>]: Member };

export const Role = {
  VIEWER: "VIEWER",
  AUTHOR: "AUTHOR",
  MEDIA_MANAGER: "MEDIA_MANAGER",
  RESEARCHER: "RESEARCHER",
  EDITOR: "EDITOR",
  ADMINISTRATOR: "ADMINISTRATOR",
  MASTER_ADMIN: "MASTER_ADMIN",
} as const satisfies Exactly<"Role">;
export type Role = EnumMembers<"Role">;

export const AuthProvider = {
  PASSWORD: "PASSWORD",
  GOOGLE: "GOOGLE",
  MICROSOFT: "MICROSOFT",
  YAHOO: "YAHOO",
} as const satisfies Exactly<"AuthProvider">;
export type AuthProvider = EnumMembers<"AuthProvider">;

export const ContentStatus = {
  DRAFT: "DRAFT",
  IN_REVIEW: "IN_REVIEW",
  SCHEDULED: "SCHEDULED",
  PUBLISHED: "PUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const satisfies Exactly<"ContentStatus">;
export type ContentStatus = EnumMembers<"ContentStatus">;

export const AccessKind = {
  EMAIL: "EMAIL",
  DOMAIN: "DOMAIN",
} as const satisfies Exactly<"AccessKind">;
export type AccessKind = EnumMembers<"AccessKind">;

export const AuditAction = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  DELETE: "DELETE",
  RESTORE: "RESTORE",
  PUBLISH: "PUBLISH",
  UNPUBLISH: "UNPUBLISH",
  ARCHIVE: "ARCHIVE",
  LOGIN: "LOGIN",
  LOGIN_FAILED: "LOGIN_FAILED",
  LOGOUT: "LOGOUT",
  PERMISSION_CHANGE: "PERMISSION_CHANGE",
  UPLOAD: "UPLOAD",
  PURGE: "PURGE",
  ROLLBACK: "ROLLBACK",
} as const satisfies Exactly<"AuditAction">;
export type AuditAction = EnumMembers<"AuditAction">;

export const SectionType = {
  HERO: "HERO",
  RICH_TEXT: "RICH_TEXT",
  STATS: "STATS",
  FEATURE_GRID: "FEATURE_GRID",
  RESEARCH_SHOWCASE: "RESEARCH_SHOWCASE",
  PROJECT_SHOWCASE: "PROJECT_SHOWCASE",
  PEOPLE_SHOWCASE: "PEOPLE_SHOWCASE",
  PUBLICATION_LIST: "PUBLICATION_LIST",
  NEWS_SHOWCASE: "NEWS_SHOWCASE",
  EVENT_SHOWCASE: "EVENT_SHOWCASE",
  GALLERY: "GALLERY",
  MEDIA_SPLIT: "MEDIA_SPLIT",
  TIMELINE: "TIMELINE",
  PARTNER_LOGOS: "PARTNER_LOGOS",
  QUOTE: "QUOTE",
  CTA: "CTA",
  FAQ: "FAQ",
  CONTACT_FORM: "CONTACT_FORM",
  MAP: "MAP",
  EMBED: "EMBED",
  DOWNLOADS: "DOWNLOADS",
  CRAFT_EXPLORER: "CRAFT_EXPLORER",
  SPACER: "SPACER",
  ACTION_STEPS: "ACTION_STEPS",
  FORM_EMBED: "FORM_EMBED",
  LINK_GRID: "LINK_GRID",
  STORY_SCROLL: "STORY_SCROLL",
  PARALLAX_BANNER: "PARALLAX_BANNER",
  HORIZONTAL_RAIL: "HORIZONTAL_RAIL",
  PROCESS_STEPS: "PROCESS_STEPS",
  PLATFORM_PILLARS: "PLATFORM_PILLARS",
  INDIA_MAP: "INDIA_MAP",
  DOCUMENT_EMBED: "DOCUMENT_EMBED",
} as const satisfies Exactly<"SectionType">;
export type SectionType = EnumMembers<"SectionType">;

export const MediaKind = {
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  AUDIO: "AUDIO",
  DOCUMENT: "DOCUMENT",
  MODEL_3D: "MODEL_3D",
  PANORAMA: "PANORAMA",
} as const satisfies Exactly<"MediaKind">;
export type MediaKind = EnumMembers<"MediaKind">;

export const PersonKind = {
  FACULTY: "FACULTY",
  SCIENTIST: "SCIENTIST",
  RESEARCHER: "RESEARCHER",
  STUDENT: "STUDENT",
  STAFF: "STAFF",
  VISITOR: "VISITOR",
  ALUMNUS: "ALUMNUS",
  DC_HANDICRAFTS: "DC_HANDICRAFTS",
} as const satisfies Exactly<"PersonKind">;
export type PersonKind = EnumMembers<"PersonKind">;

export const ProjectStatus = {
  PROPOSED: "PROPOSED",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  ON_HOLD: "ON_HOLD",
} as const satisfies Exactly<"ProjectStatus">;
export type ProjectStatus = EnumMembers<"ProjectStatus">;

export const PublicationKind = {
  JOURNAL_ARTICLE: "JOURNAL_ARTICLE",
  CONFERENCE_PAPER: "CONFERENCE_PAPER",
  BOOK: "BOOK",
  BOOK_CHAPTER: "BOOK_CHAPTER",
  PATENT: "PATENT",
  DATASET: "DATASET",
  SOFTWARE: "SOFTWARE",
  PREPRINT: "PREPRINT",
  THESIS: "THESIS",
  REPORT: "REPORT",
  FLYER: "FLYER",
  BOOKLET: "BOOKLET",
} as const satisfies Exactly<"PublicationKind">;
export type PublicationKind = EnumMembers<"PublicationKind">;

export const EventMode = {
  IN_PERSON: "IN_PERSON",
  ONLINE: "ONLINE",
  HYBRID: "HYBRID",
} as const satisfies Exactly<"EventMode">;
export type EventMode = EnumMembers<"EventMode">;

export const RegistrationStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  WAITLISTED: "WAITLISTED",
  CANCELLED: "CANCELLED",
  ATTENDED: "ATTENDED",
} as const satisfies Exactly<"RegistrationStatus">;
export type RegistrationStatus = EnumMembers<"RegistrationStatus">;

export const AnnouncementTone = {
  INFO: "INFO",
  SUCCESS: "SUCCESS",
  WARNING: "WARNING",
  URGENT: "URGENT",
} as const satisfies Exactly<"AnnouncementTone">;
export type AnnouncementTone = EnumMembers<"AnnouncementTone">;

export const SubmissionStatus = {
  NEW: "NEW",
  IN_PROGRESS: "IN_PROGRESS",
  REPLIED: "REPLIED",
  ARCHIVED: "ARCHIVED",
  SPAM: "SPAM",
} as const satisfies Exactly<"SubmissionStatus">;
export type SubmissionStatus = EnumMembers<"SubmissionStatus">;

export const SubscriberStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  UNSUBSCRIBED: "UNSUBSCRIBED",
} as const satisfies Exactly<"SubscriberStatus">;
export type SubscriberStatus = EnumMembers<"SubscriberStatus">;

export const NewsletterMailKind = {
  CONFIRMATION: "CONFIRMATION",
  ALREADY_SUBSCRIBED: "ALREADY_SUBSCRIBED",
  WELCOME: "WELCOME",
  UNSUBSCRIBE_RECEIPT: "UNSUBSCRIBE_RECEIPT",
  ISSUE: "ISSUE",
  ISSUE_TEST: "ISSUE_TEST",
} as const satisfies Exactly<"NewsletterMailKind">;
export type NewsletterMailKind = EnumMembers<"NewsletterMailKind">;

export const NewsletterMailState = {
  RECORDED: "RECORDED",
  SENT: "SENT",
  FAILED: "FAILED",
  SENDING: "SENDING",
  SUPPRESSED: "SUPPRESSED",
  CANCELLED: "CANCELLED",
} as const satisfies Exactly<"NewsletterMailState">;
export type NewsletterMailState = EnumMembers<"NewsletterMailState">;

export const NewsletterTemplate = {
  CLASSIC: "CLASSIC",
  DISPATCH: "DISPATCH",
  FIELD_NOTES: "FIELD_NOTES",
  SPOTLIGHT: "SPOTLIGHT",
  INVITATION: "INVITATION",
  RESEARCH: "RESEARCH",
  ANNOUNCEMENT: "ANNOUNCEMENT",
} as const satisfies Exactly<"NewsletterTemplate">;
export type NewsletterTemplate = EnumMembers<"NewsletterTemplate">;

export const NewsletterIssueStatus = {
  DRAFT: "DRAFT",
  SCHEDULED: "SCHEDULED",
  SENDING: "SENDING",
  SENT: "SENT",
  CANCELLED: "CANCELLED",
} as const satisfies Exactly<"NewsletterIssueStatus">;
export type NewsletterIssueStatus = EnumMembers<"NewsletterIssueStatus">;
