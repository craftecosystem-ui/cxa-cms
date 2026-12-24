import type { NextRequest } from "next/server";
import type { JsonValue } from "@prisma/orm-framework/contract";
import { optionalFilters } from "@prisma/orm-postgres/orm-client";
import { z } from "@/lib/zod";
import { isExternalHref, richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";
import { db } from "@/lib/db";
import type { PersonKind } from "@/lib/enums";
import {
  assertSameOrigin,
  badRequest,
  clientIp,
  conflict,
  forbidden,
  ok,
  parseQuery,
  route,
  userAgent
} from "@/lib/api";
import { mutateWithHistory, type AuditContext } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import { canManageContent, canPublish } from "@/lib/permissions";
import { indexDocument, searchDocFromPerson } from "@/lib/search/index";
import { parseStudioJson, screenFramingField, textSearch } from "@/lib/studio/crud";
import { unique } from "@/lib/utils";
import type { Person } from "@/lib/models";

/**
 * People: the list, and creating a profile.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PEOPLE ARE AN EDITOR-LEVEL TABLE, so the capability is `canManageContent` and not
 * `canManageResearch` — the same predicate `app/studio/people/page.tsx` calls before it renders
 * anything. A researcher owns the research tables; a profile speaks for a colleague.
 *
 * TWO SWITCHES DECIDE WHERE SOMEBODY APPEARS AND THEY ARE INDEPENDENT.
 *   • `status` decides whether the profile page exists on the public site at all.
 *   • `isVisible` decides whether they are listed on /people.
 * The combination that matters is published-but-not-listed: a visiting researcher linked from a project,
 * or an alumnus somebody's paper still cites, without either appearing in the current roster. Both feed
 * the search index's `isPublished`, because search is a public listing too (lib/search/index.ts).
 *
 * EVERYTHING IN THE CONTACT BLOCK IS PUBLIC, so the email address is validated rather than stored as
 * typed. A broken `mailto:` on a public profile is a defect every reader can see, and the field is
 * optional — so the remedy is always available: correct it, or clear it.
 *
 * THE ORCID IS NOT REFUSED FOR ITS SHAPE, deliberately. The editor already warns about a malformed one
 * and it is the reader's decision whether to fix it now; a 422 here would block every other change on the
 * profile — including the autosave — until the identifier was right.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 500;
const MAX_INTERESTS = 40;

const CONTENT_STATUSES = ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;

/**
 * Every `PersonKind`, as a tuple, for the Zod field below.
 *
 * `satisfies` rather than a bare `as const`: a group added to the Prisma enum and forgotten here would
 * otherwise be a SILENT gap — Prisma still accepts the value, so nothing fails to compile and nothing
 * throws; the studio simply cannot save a profile into the new group, and the only symptom is a picker
 * option that hits a 422. The clause makes that a compile error instead. (The same tuple, for the same
 * reason, is in ./[id]/route.ts and ./reorder/route.ts.)
 */
const PERSON_KINDS = [
  "FACULTY",
  "SCIENTIST",
  "RESEARCHER",
  "STUDENT",
  "STAFF",
  "VISITOR",
  "ALUMNUS",
  "DC_HANDICRAFTS"
] as const satisfies readonly PersonKind[];

const slugField = z
  .string()
  .trim()
  .min(1, "The web address is empty. It is the part after /people/ and it cannot be blank.")
  .max(96, "Keep the web address to 96 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "A web address can only use lower-case letters, numbers and single hyphens — “anita-sharma”, not “Anita Sharma”."
  );

/** Envelope only; the node tree belongs to `components/RichText.tsx`. See lib/sections/schema.ts. */
// Every link mark is checked against lib/safe-href.ts on SAVE, not only when rendering: a stored
// `javascript:` or `//evil.example` href is refused here, in front of whoever sent it.
const richTextField = z
  .union([
    z.object({ type: z.literal("doc"), content: z.array(z.unknown()).optional() }).loose(),
    z.null()
  ])
  .refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE });

/** A full address, so a link on the profile actually goes somewhere. A bare domain is refused with the reason. */
const urlField = z
  .string()
  .trim()
  .max(1000)
  .regex(/^https?:\/\/\S+$/i, "A web address has to begin with https:// so the link works from the profile page.")
  // …and must parse as one (lib/safe-href.ts): `https:///x` or a backslash would not link where it says.
  .refine(isExternalHref, "A web address has to begin with https:// so the link works from the profile page.")
  .nullable();

const PersonBody = z.object({
  name: z.string().trim().min(1, "The profile needs a name.").max(200).optional(),
  slug: slugField.optional(),
  kind: z.enum(PERSON_KINDS).optional(),
  designation: z.string().trim().max(200).nullable().optional(),
  department: z.string().trim().max(200).nullable().optional(),
  bio: z.string().trim().max(3000).nullable().optional(),
  bioRich: richTextField.optional(),
  researchInterests: z.array(z.string().trim().min(1).max(120)).max(MAX_INTERESTS).optional(),
  email: z
    .string()
    .trim()
    .max(254)
    .email("That does not look like an email address. Check for a missing @ or a typo in the domain — it is shown publicly.")
    .nullable()
    .optional(),
  phone: z.string().trim().max(60).nullable().optional(),
  website: urlField.optional(),
  linkedin: urlField.optional(),
  googleScholar: urlField.optional(),
  /** Stored as typed. See the header for why the shape is not enforced. */
  orcid: z.string().trim().max(40).nullable().optional(),
  /** A username or a full address — the profile page copes with either, so both are accepted. */
  github: z.string().trim().max(200).nullable().optional(),
  photoId: z.string().trim().min(1).max(64).nullable().optional(),
  /**
   * The portrait's per-screen framing. One schema for all twelve record columns — see
   * `screenFramingField` in lib/studio/crud.ts for why it is `.nullable().optional()` and not one or the
   * other. Accepted here as well as on `PATCH` so a profile created with a framed portrait keeps it.
   */
  photoScreens: screenFramingField(),
  startedOn: z.coerce.date().nullable().optional(),
  endedOn: z.coerce.date().nullable().optional(),
  sortOrder: z.number().int().min(-9999).max(9999).optional(),
  isVisible: z.boolean().optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  createRedirect: z.boolean().optional()
});

/** The columns `searchDocFromPerson` reads, plus what the index row needs to resolve publication state. */
const INDEX_COLUMNS = [
  "id",
  "slug",
  "name",
  "kind",
  "designation",
  "department",
  "bio",
  "bioRich",
  "researchInterests",
  "isVisible",
  "status",
  "publishedAt",
  "deletedAt"
] as const;

type IndexRow = Pick<Person, (typeof INDEX_COLUMNS)[number]>;

/** A nullable `Json` column's value: `null`, which is SQL NULL, for nothing. */
function jsonColumn(value: unknown): JsonValue | null {
  if (value === null || value === undefined) return null;
  return value as JsonValue;
}

function auditContext(request: NextRequest, actor: { id: string; email: string }): AuditContext {
  return { actor, ipAddress: clientIp(request), userAgent: userAgent(request) };
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────────────────────────────────────────────────────────

const boundedInt = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, `${label} has to be a whole number.`)
    .refine((value) => {
      const parsed = Number.parseInt(value, 10);
      return parsed >= min && parsed <= max;
    }, `${label} has to be between ${min} and ${max}.`)
    .optional();

function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const ListQuery = z.object({
  q: z.string().trim().max(200).optional(),
  kind: z.enum(PERSON_KINDS).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  page: boundedInt("The page number", 1, 100000),
  pageSize: boundedInt("The page size", 1, MAX_PAGE_SIZE)
});

export const GET = route(async (request: Request) => {
  await requireCapability(
    canManageContent,
    "People need editor access or higher. An administrator can raise yours."
  );

  const raw = parseQuery(request, ListQuery);
  const page = toInt(raw.page, 1);
  const pageSize = toInt(raw.pageSize, DEFAULT_PAGE_SIZE);

  const matching = db.orm.public.Person.where({ deletedAt: null })
    .with(optionalFilters({ kind: raw.kind || undefined, status: raw.status || undefined }))
    .where(textSearch(raw.q ?? "", ["name", "designation", "department", "slug"]));

  const [rows, total] = await Promise.all([
    matching
      // The group, then the manual order inside it, then the name. Ties break on the name so the order is
      // TOTAL and stable — an unstable sort renders a different roster on every request (schema, `Person`).
      .orderBy([(person) => person.kind.asc(), (person) => person.sortOrder.asc(), (person) => person.name.asc()])
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .select(
        "id",
        "slug",
        "name",
        "kind",
        "designation",
        "department",
        "photoId",
        "sortOrder",
        "isVisible",
        "status",
        "publishedAt",
        "startedOn",
        "endedOn",
        "updatedAt"
      )
      .include("projects", (projects) => projects.count())
      .include("publications", (publications) => publications.count())
      .include("events", (events) => events.count())
      .all(),
    matching.aggregate((people) => ({ total: people.count() })).then(({ total }) => total)
  ]);

  // The three counts as `_count`, as this list has always answered them.
  const items = rows.map(({ projects, publications, events, ...row }) => ({
    ...row,
    _count: { projects, publications, events }
  }));

  return ok({ items, total, page, pageSize });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// POST
// ─────────────────────────────────────────────────────────────────────────────────────────────────

export const POST = route(async (request: NextRequest) => {
  assertSameOrigin(request);

  const user = await requireCapability(
    canManageContent,
    "Creating a profile needs editor access or higher. An administrator can raise yours."
  );

  const body = await parseStudioJson(request, PersonBody);

  // Required on create even though the schema is partial for `PATCH`'s sake, so the two paths cannot drift
  // on a field's rules.
  if (!body.name) throw badRequest("The profile needs a name before it can be created.");
  if (!body.slug) throw badRequest("The profile needs a web address before it can be created.");

  const status = body.status ?? "DRAFT";
  if ((status === "PUBLISHED" || status === "SCHEDULED") && !canPublish(user)) {
    throw forbidden(
      "Publishing needs editor access, or permission to publish granted by an administrator. " +
        "Save it as a draft and ask an editor to publish it."
    );
  }

  if (body.startedOn && body.endedOn && body.endedOn < body.startedOn) {
    throw badRequest("The leaving date is before the joining date. Check both before saving.");
  }

  const taken = await db.orm.public.Person.where({ slug: body.slug }).select("id", "name", "deletedAt").first();
  if (taken) {
    throw conflict(
      taken.deletedAt
        ? `The address /people/${body.slug} belongs to ${taken.name}, whose profile is in the recycle bin. Restore it, or choose a different address.`
        : `The address /people/${body.slug} is already used by ${taken.name}. Add a middle initial or a second name to tell them apart.`
    );
  }

  if (body.photoId) {
    const photo = await db.orm.public.MediaAsset.where({ id: body.photoId, deletedAt: null }).select("id").first();
    if (!photo) throw badRequest("The photograph is no longer in the media library. Choose another.");
  }

  const name = body.name;
  const slug = body.slug;

  const created = await mutateWithHistory<IndexRow>(
    auditContext(request, { id: user.id, email: user.email }),
    { action: "CREATE", entityType: "Person", entityLabel: name, summary: "Created" },
    async (tx) => {
      const row = await tx.orm.public.Person.select(...INDEX_COLUMNS).create({
        name,
        slug,
        kind: body.kind ?? "STAFF",
        designation: body.designation?.trim() || null,
        department: body.department?.trim() || null,
        bio: body.bio?.trim() || null,
        bioRich: jsonColumn(body.bioRich),
        researchInterests: unique(
          (body.researchInterests ?? []).map((interest) => interest.trim()).filter(Boolean)
        ),
        email: body.email?.trim().toLowerCase() || null,
        phone: body.phone?.trim() || null,
        website: body.website?.trim() || null,
        linkedin: body.linkedin?.trim() || null,
        googleScholar: body.googleScholar?.trim() || null,
        orcid: body.orcid?.trim() || null,
        github: body.github?.trim() || null,
        photoId: body.photoId ?? null,
        // Written through beside the id it frames, through `jsonColumn`.
        photoScreens: jsonColumn(body.photoScreens),
        startedOn: body.startedOn ?? null,
        endedOn: body.endedOn ?? null,
        sortOrder: body.sortOrder ?? 0,
        isVisible: body.isVisible ?? true,
        status,
        // Stamped by the server: it is a fact about the system, not about somebody's laptop clock.
        publishedAt: status === "PUBLISHED" ? new Date() : null
      });

      await indexDocument(tx, searchDocFromPerson(row));
      return row;
    }
  );

  return ok(created, { status: 201 });
});
