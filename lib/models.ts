import type { Scalars } from "@prisma/orm-postgres/components/runtime";

import type { Models } from "@/prisma/contract.d";

/**
 * One type per model: the row a query returns with every scalar field and no relation, named as
 * `@prisma/client` named it before Prisma 8, so a component can type a prop as `Post` without importing
 * the client. Types only: nothing here reaches the browser. A row with relations is a `Shape<...>`
 * (`@prisma/orm-postgres/components/runtime`), or `ResultType<typeof query>` of the query that reads it.
 */
export type User = Scalars<Models.public_User>;
export type StudioAccess = Scalars<Models.public_StudioAccess>;
export type OAuthAccount = Scalars<Models.public_OAuthAccount>;
export type Session = Scalars<Models.public_Session>;
export type AuditLog = Scalars<Models.public_AuditLog>;
export type Revision = Scalars<Models.public_Revision>;
export type ContentLock = Scalars<Models.public_ContentLock>;
export type Page = Scalars<Models.public_Page>;
export type PageSection = Scalars<Models.public_PageSection>;
export type PageTemplate = Scalars<Models.public_PageTemplate>;
export type MediaFolder = Scalars<Models.public_MediaFolder>;
export type MediaAsset = Scalars<Models.public_MediaAsset>;
export type MediaVariant = Scalars<Models.public_MediaVariant>;
export type MediaCollection = Scalars<Models.public_MediaCollection>;
export type MediaCollectionItem = Scalars<Models.public_MediaCollectionItem>;
export type FileAsset = Scalars<Models.public_FileAsset>;
export type FileVersion = Scalars<Models.public_FileVersion>;
export type Person = Scalars<Models.public_Person>;
export type ResearchArea = Scalars<Models.public_ResearchArea>;
export type ResearchAreaMember = Scalars<Models.public_ResearchAreaMember>;
export type ResearchAreaContributor = Scalars<Models.public_ResearchAreaContributor>;
export type PendingEdit = Scalars<Models.public_PendingEdit>;
export type ResearchAreaContributorInvite = Scalars<Models.public_ResearchAreaContributorInvite>;
export type Project = Scalars<Models.public_Project>;
export type ProjectMember = Scalars<Models.public_ProjectMember>;
export type ProjectMilestone = Scalars<Models.public_ProjectMilestone>;
export type ProjectMedia = Scalars<Models.public_ProjectMedia>;
export type ProjectFile = Scalars<Models.public_ProjectFile>;
export type ProjectPartner = Scalars<Models.public_ProjectPartner>;
export type ProjectFaq = Scalars<Models.public_ProjectFaq>;
export type Publication = Scalars<Models.public_Publication>;
export type PublicationAuthor = Scalars<Models.public_PublicationAuthor>;
export type Category = Scalars<Models.public_Category>;
export type Tag = Scalars<Models.public_Tag>;
export type Post = Scalars<Models.public_Post>;
export type PostTag = Scalars<Models.public_PostTag>;
export type CoeEvent = Scalars<Models.public_CoeEvent>;
export type EventAgendaItem = Scalars<Models.public_EventAgendaItem>;
export type EventSpeaker = Scalars<Models.public_EventSpeaker>;
export type EventMedia = Scalars<Models.public_EventMedia>;
export type EventTag = Scalars<Models.public_EventTag>;
export type EventRegistration = Scalars<Models.public_EventRegistration>;
export type CraftRegion = Scalars<Models.public_CraftRegion>;
export type CraftSchool = Scalars<Models.public_CraftSchool>;
export type Craft = Scalars<Models.public_Craft>;
export type CraftMedia = Scalars<Models.public_CraftMedia>;
export type GalleryAlbum = Scalars<Models.public_GalleryAlbum>;
export type GalleryItem = Scalars<Models.public_GalleryItem>;
export type Partner = Scalars<Models.public_Partner>;
export type NavigationItem = Scalars<Models.public_NavigationItem>;
export type Announcement = Scalars<Models.public_Announcement>;
export type Setting = Scalars<Models.public_Setting>;
export type ContactSubmission = Scalars<Models.public_ContactSubmission>;
export type PageViewDaily = Scalars<Models.public_PageViewDaily>;
export type DownloadEvent = Scalars<Models.public_DownloadEvent>;
export type SearchQueryLog = Scalars<Models.public_SearchQueryLog>;
export type SearchDocument = Scalars<Models.public_SearchDocument>;
export type Redirect = Scalars<Models.public_Redirect>;
export type RateLimitBucket = Scalars<Models.public_RateLimitBucket>;
export type SearchReindexQueue = Scalars<Models.public_SearchReindexQueue>;
export type NewsletterSubscriber = Scalars<Models.public_NewsletterSubscriber>;
export type NewsletterDelivery = Scalars<Models.public_NewsletterDelivery>;
export type NewsletterIssue = Scalars<Models.public_NewsletterIssue>;
export type AccessLog = Scalars<Models.public_AccessLog>;
