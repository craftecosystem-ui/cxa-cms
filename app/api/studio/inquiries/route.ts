import type { NextRequest } from "next/server";
import { z } from "@/lib/zod";
import { badRequest, ok, route } from "@/lib/api";
import { requireCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import type { SubmissionStatus } from "@/lib/enums";
import { canManageInquiries } from "@/lib/permissions";
import { parseStudioQuery, textSearch } from "@/lib/studio/crud";
import { truncateWords } from "@/lib/utils";

/**
 * The contact inbox: what has come in, who is dealing with it, and how old it is.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SPAM IS FILTERED OUT OF THE WORKING LIST AND COUNTED IN THE ANSWER.
 *
 * `lib/spam.ts` MARKS; it never deletes, and the asymmetry is total. A false positive that was stored can
 * be found, read and answered a day late. A false positive that was discarded is a collaboration enquiry
 * or a PhD application that never existed — the sender was told "thank you", believes they made contact,
 * and waits.
 *
 * So an unfiltered list leaves the ones marked SPAM out (an inbox with the spam in it is an inbox nobody
 * triages) and `counts` says how many were left out, per state, IGNORING the filters. That number is what
 * lets the screen print "12 messages were marked as spam and are not in this list" — a list that quietly
 * stops is indistinguishable from a place with no records (contract §1.6).
 *
 * ⚠ THERE IS NO DELETE ENDPOINT ANYWHERE UNDER `/api/studio/inquiries`, AND THERE MUST NEVER BE ONE. A
 * deleted enquiry is a lost enquiry: it is somebody's only attempt to reach the Centre and there is no
 * second copy anywhere. ARCHIVING clears the queue and keeps every word. The recycle bin is the only
 * removal path, and it is reached from its own screen, one record at a time, by an administrator.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * `canManageInquiries` — editor and above, because a reply speaks for the institution.
 *
 * ⚠ THE BULK ARCHIVE AND THE CSV EXPORT LIVE IN `[id]/route.ts`, on the reserved ids `bulk` and `export`.
 * The header of that file explains why. They are collection-level operations and would ordinarily sit
 * here; the paths the inbox screen calls are what decided it.
 */

export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
/** Deep paging into an inbox is always a sign the filters are the better tool. */
const MAX_PAGE = 400;

/** How much of the message the list carries. The whole thing is in the detail response. */
const PREVIEW_CHARS = 160;

/** The states, so a filter value can be checked without a second list of them. */
const STATES = ["NEW", "IN_PROGRESS", "REPLIED", "ARCHIVED", "SPAM"] as const;

/**
 * The states an unfiltered list shows. SPAM is deliberately absent — see the header.
 */
const WORKING_STATES: readonly SubmissionStatus[] = ["NEW", "IN_PROGRESS", "REPLIED", "ARCHIVED"];

/**
 * The reserved words the assignee filter uses.
 *
 * `buildQuery` in lib/client/fetcher.ts DROPS the empty string, so a filter meaning "nobody" cannot be
 * expressed as `assignee=` — it would be indistinguishable from not filtering at all. The reserved word is
 * the documented way round that, and this handler is the half that maps it.
 */
const UNASSIGNED = "none";

const ListQuery = z.object({
  q: z.string().trim().max(200).optional(),
  state: z.enum(STATES).optional(),
  /** A user id, or the reserved word `none`. */
  assignee: z.string().trim().max(64).optional(),
  formKey: z.string().trim().max(40).optional(),
  page: z
    .string()
    .trim()
    .regex(/^\d{1,4}$/, "The page must be a whole number.")
    .optional(),
  pageSize: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, "The page size must be a whole number.")
    .optional()
});

export const GET = route(async (request: NextRequest) => {
  await requireCapability(
    canManageInquiries,
    "The contact inbox needs editor access or higher. An administrator can raise yours."
  );

  const query = parseStudioQuery(request, ListQuery);

  const q = query.q ?? "";
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, query.pageSize ? Number.parseInt(query.pageSize, 10) : DEFAULT_PAGE_SIZE)
  );
  const page = Math.min(MAX_PAGE, Math.max(1, query.page ? Number.parseInt(query.page, 10) : 1));

  const assignee = query.assignee ?? "";
  if (assignee.length > 0 && assignee !== UNASSIGNED) {
    const exists = await db.orm.public.User.where({ id: assignee }).select("id").first();
    if (!exists) {
      // Refused rather than answered with nothing. An id that no longer names anybody would produce an
      // empty inbox, which reads as "there are no enquiries" rather than "that person has gone".
      throw badRequest(
        "The person you filtered by no longer has an account here, so the filter could not be applied. Clear it to see the inbox again."
      );
    }
  }

  const formKey = query.formKey ?? "";

  // The recycle bin is `deletedAt IS NOT NULL`, and a row in it is already invisible everywhere else.
  const matching = db.orm.public.ContactSubmission.where({ deletedAt: null })
    .where((row) => (query.state ? row.state.eq(query.state) : row.state.in([...WORKING_STATES])))
    .with((rows) =>
      assignee === UNASSIGNED
        ? rows.where({ assigneeId: null })
        : assignee.length > 0 && rows.where({ assigneeId: assignee })
    )
    .with((rows) => formKey.length > 0 && rows.where({ formKey }))
    .where(textSearch(q, ["name", "email", "organisation", "subject", "message"]));

  const [rows, total] = await Promise.all([
    matching
      .select(
        "id",
        "name",
        "email",
        "organisation",
        "subject",
        "formKey",
        "state",
        "repliedAt",
        "spamScore",
        "spamReason",
        "internalNote",
        "message",
        "createdAt"
      )
      .include("assignee", (person) => person.select("id", "name"))
      // Newest first, with the id as the tiebreak so two enquiries that arrived in the same millisecond
      // keep a stable order between requests — an unstable sort shows a row twice across two pages.
      .orderBy([(row) => row.createdAt.desc(), (row) => row.id.desc()])
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .all(),
    matching.aggregate((a) => ({ n: a.count() })).then((counted) => counted.n)
  ]);

  /**
   * The counts IGNORE the filters, on purpose.
   *
   * A count that only ever describes the current selection can never tell the reader that there are twelve
   * messages they are not being shown. This is the number the spam sentence is built from.
   *
   * Read after the page rather than beside it, so the count may be a moment newer than the page, which is
   * invisible in a number rendered as "12 marked as spam".
   */
  const grouped = await db.orm.public.ContactSubmission.where({ deletedAt: null })
    .groupBy("state")
    .orderBy((group) => group.state.asc())
    .aggregate((a) => ({ count: a.count() }));

  const counts: Partial<Record<SubmissionStatus, number>> = {};
  for (const entry of grouped) counts[entry.state] = entry.count;

  return ok({
    items: rows.map((row) => {
      // The note itself is NOT in the list: it is internal correspondence about somebody, and a list that
      // carried it would put it in every cached response and every screenshot of the inbox. Whether one
      // exists is what the table needs.
      const { internalNote, message, ...rest } = row;
      return {
        ...rest,
        hasNote: (internalNote ?? "").trim().length > 0,
        preview: truncateWords(message.replace(/\s+/g, " "), PREVIEW_CHARS)
      };
    }),
    total,
    page,
    pageSize,
    truncated: page * pageSize < total,
    counts
  });
});
