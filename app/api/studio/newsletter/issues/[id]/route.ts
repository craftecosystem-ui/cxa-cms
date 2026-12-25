import type { NextRequest } from "next/server";
import type { JsonValue } from "@prisma/orm-framework/contract";

import { ApiError, assertSameOrigin, conflict, describeZodError, ok, route } from "@/lib/api";
import { mutateWithHistory } from "@/lib/audit";
import { requireCapability } from "@/lib/auth/current-user";
import type { NewsletterIssue } from "@/lib/models";
import { issueDeliveryCounts } from "@/lib/newsletter/issues";
import {
  ISSUE,
  IssuePatchBody,
  assertEditable,
  assertMayChangeScheduled,
  assertMayEdit,
  issueStatusesEditableBy,
  loadIssue,
  storedBody,
  type IssueRow
} from "@/lib/newsletter/issue-studio";
import {
  NEWSLETTER_TEMPLATES,
  TEMPLATE_DATA_SCHEMAS,
  isDesignedTemplate,
  type DesignedTemplate
} from "@/lib/newsletter/template-data";
import { canAuthor } from "@/lib/permissions";
import { buildAuditContext, parseStudioJson } from "@/lib/studio/crud";
import { z } from "@/lib/zod";

/**
 * One newsletter issue: read it with its live delivery counts, save the draft, or remove a draft.
 *
 * Editing is allowed while the issue is a draft or scheduled. Once it is queued the words are what went
 * out, and the route says so rather than saving a change nobody will receive.
 */

export const dynamic = "force-dynamic";

/** The design and its fields are saved with the words, so one Save keeps the issue whole. */
const IssueSaveBody = IssuePatchBody.extend({
  template: z.enum(NEWSLETTER_TEMPLATES).optional(),
  templateData: z.unknown().optional()
});

/** A design's fields, checked against that design. A problem is reported against the field it is in. */
function storedTemplateData(template: DesignedTemplate, raw: unknown): JsonValue {
  const parsed = TEMPLATE_DATA_SCHEMAS[template].safeParse(raw ?? {});
  if (!parsed.success) {
    const { message, fieldErrors } = describeZodError(parsed.error);
    throw new ApiError(422, message, {
      code: "validation_failed",
      fieldErrors: Object.fromEntries(Object.entries(fieldErrors).map(([field, messages]) => [`templateData.${field}`, messages]))
    });
  }
  return parsed.data as JsonValue;
}

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (_request: NextRequest, context: Context) => {
  await requireCapability(canAuthor, "Newsletter issues need author access or higher.");
  const { id } = await context.params;
  const item = await loadIssue(id);
  const counts = await issueDeliveryCounts(id);
  return ok({ item, counts });
});

export const PATCH = route(async (request: NextRequest, context: Context) => {
  assertSameOrigin(request);
  const user = await requireCapability(canAuthor, "Changing a newsletter issue needs author access or higher.");
  const { id } = await context.params;
  const body = await parseStudioJson(request, IssueSaveBody);

  const before = await loadIssue(id);
  assertMayEdit(user, before);
  assertEditable(before.status);
  assertMayChangeScheduled(user, before.status);

  if (body.expectedUpdatedAt && body.expectedUpdatedAt !== before.updatedAt.toISOString()) {
    throw conflict(
      "Somebody else has saved this issue since you opened it. Copy anything you need, then reload to see their version."
    );
  }

  const data: Pick<NewsletterIssue, "updatedById"> &
    Partial<Pick<NewsletterIssue, "title" | "subject" | "preheader" | "body" | "template" | "templateData">> = {
    updatedById: user.id
  };
  if (body.title !== undefined) data.title = body.title;
  if (body.subject !== undefined) data.subject = body.subject;
  if (body.preheader !== undefined) {
    data.preheader = body.preheader && body.preheader.length > 0 ? body.preheader : null;
  }
  if (body.body !== undefined) data.body = storedBody(body.body);
  if (body.template !== undefined || body.templateData !== undefined) {
    const template = body.template ?? before.template;
    data.template = template;
    data.templateData = isDesignedTemplate(template)
      ? storedTemplateData(template, body.templateData ?? before.templateData)
      : null;
  }

  const updated = await mutateWithHistory<IssueRow>(
    buildAuditContext(request, user),
    { action: "UPDATE", entityType: "NewsletterIssue", entityLabel: body.title ?? before.title, before },
    async (tx) => {
      // Guarded on the status, so a save that races a Send cannot change the words after they were queued.
      const editable = issueStatusesEditableBy(user);
      const changed = await tx.orm.public.NewsletterIssue.where({ id, deletedAt: null })
        .where((row) => row.status.in(editable))
        .updateAndCount(data);
      if (changed === 0) {
        throw conflict("This issue was scheduled, sent or cancelled while you were editing it, so the change was not saved.");
      }
      return tx.orm.public.NewsletterIssue.where({ id }).with(ISSUE).firstOrThrow();
    }
  );

  return ok({ item: updated });
});

export const DELETE = route(async (request: NextRequest, context: Context) => {
  assertSameOrigin(request);
  const user = await requireCapability(canAuthor, "Removing a newsletter issue needs author access or higher.");
  const { id } = await context.params;

  const before = await loadIssue(id);
  assertMayEdit(user, before);
  if (before.status !== "DRAFT") {
    throw conflict(
      "Only a draft can be removed. A scheduled issue has to be taken off the schedule first, and a sent one is a record of what went out."
    );
  }

  await mutateWithHistory<IssueRow>(
    buildAuditContext(request, user),
    { action: "DELETE", entityType: "NewsletterIssue", entityLabel: before.title, before, revise: false },
    async (tx) => {
      const changed = await tx.orm.public.NewsletterIssue.where({ id, deletedAt: null, status: "DRAFT" }).updateAndCount({
        deletedAt: new Date(),
        updatedById: user.id
      });
      if (changed === 0) throw conflict("This issue changed while you were looking at it. Reload and try again.");
      return tx.orm.public.NewsletterIssue.where({ id }).with(ISSUE).firstOrThrow();
    }
  );

  return ok({ removed: true });
});
