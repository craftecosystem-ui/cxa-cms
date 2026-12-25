import type { NextRequest } from "next/server";
import type { JsonValue } from "@prisma/orm-framework/contract";

import { z } from "@/lib/zod";
import { assertSameOrigin, badRequest, ok, route } from "@/lib/api";
import { requireCapability } from "@/lib/auth/current-user";
import { mutateWithHistory } from "@/lib/audit";
import { db } from "@/lib/db";
import { docText, isRichDoc, needsTranslation, normaliseText, sourceKey, type RichDoc } from "@/lib/i18n/content";
import { LOCALE_META, PREFIXED_LOCALES, type PrefixedLocale } from "@/lib/i18n/locales";
import { canManageStructure } from "@/lib/permissions";
import { richTextLinksAreSafe, UNSAFE_RICH_TEXT_LINK_MESSAGE } from "@/lib/safe-href";
import { buildAuditContext, parseStudioJson } from "@/lib/studio/crud";

/**
 * One translation, in a served language, of one piece of the site's English (`ContentTranslation`), saved
 * from the studio's Translations screen (app/studio/translations).
 *
 * The client sends the English exactly as the screen showed it and this route derives the key with
 * `sourceKey()` — the same function the public renderer looks translations up with — so the studio and
 * the site can never disagree about which English a translation belongs to. An empty translation
 * deletes the row, and that piece of the site goes back to English. Every write is audited with the
 * row as it was and as it is, and refreshes the public site like any other publishing write
 * (lib/public-refresh.ts): "translations" is deliberately not one of its private resources.
 *
 * Editor access or higher, the same as the Pages screen whose words these are.
 */

export const dynamic = "force-dynamic";

const TEXT_MAX = 20_000;

const richDoc = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()) })
  .loose()
  .refine(richTextLinksAreSafe, { message: UNSAFE_RICH_TEXT_LINK_MESSAGE });

const Body = z.object({
  locale: z.enum(PREFIXED_LOCALES),
  kind: z.enum(["TEXT", "DOC"]),
  source: z.union([z.string().max(TEXT_MAX), z.object({ type: z.literal("doc") }).loose()]),
  text: z.string().max(TEXT_MAX).optional(),
  doc: richDoc.nullable().optional()
});

const PERMISSION_MESSAGE = "Translating the site needs editor access or higher. An administrator can raise yours.";

/** A write's row, or a plain error when it vanished under the write: the transaction rolls back, as Prisma 7's P2025 made it. */
function written<Row>(row: Row | null): Row {
  if (row === null) throw new Error("The translation disappeared while it was being changed.");
  return row;
}

function labelFor(locale: PrefixedLocale, english: string): string {
  const line = normaliseText(english);
  return `${LOCALE_META[locale].englishName}: ${line.length > 80 ? `${line.slice(0, 79)}…` : line}`;
}

export const PUT = route(async (request: NextRequest) => {
  assertSameOrigin(request);
  const user = await requireCapability(canManageStructure, PERMISSION_MESSAGE);
  const body = await parseStudioJson(request, Body);

  if (body.kind === "TEXT" && typeof body.source !== "string") {
    throw badRequest("A line of text was expected as the English, and something else arrived. Nothing has been saved.");
  }
  if (body.kind === "DOC" && !isRichDoc(body.source)) {
    throw badRequest("A formatted passage was expected as the English, and something else arrived. Nothing has been saved.");
  }

  const englishText = typeof body.source === "string" ? body.source : docText(body.source);
  if (!needsTranslation(englishText)) {
    throw badRequest("That English has no words in it to translate, so nothing has been saved.");
  }

  const key = sourceKey(body.kind, body.source as string | RichDoc);
  const text = body.kind === "TEXT" ? (body.text ?? "").trim() : "";
  const doc = body.kind === "DOC" && body.doc && docText(body.doc).trim().length > 0 ? body.doc : null;
  const empty = body.kind === "TEXT" ? text.length === 0 : doc === null;

  const where = { locale: body.locale, sourceHash: key.hash };
  const before = await db.orm.public.ContentTranslation.where(where).first();
  const context = buildAuditContext(request, user);
  const entityLabel = labelFor(body.locale, englishText);
  const language = LOCALE_META[body.locale].englishName;

  if (empty) {
    if (!before) {
      return ok({ translation: null, message: `There was no ${language} for this, so there was nothing to remove.` });
    }
    await mutateWithHistory<{ id: string }>(
      context,
      { action: "DELETE", entityType: "ContentTranslation", entityLabel, revise: false, before },
      async (tx) => written(await tx.orm.public.ContentTranslation.where(where).select("id").deleteFirst())
    );
    return ok({
      translation: null,
      message: `The ${language} has been removed. The site shows the English here until it is translated again.`
    });
  }

  // A line of text leaves `doc` as it is, as Prisma 7's `undefined` did; a passage writes it.
  const data = {
    kind: body.kind,
    source: key.source,
    text: body.kind === "TEXT" ? text : null,
    ...(body.kind === "DOC" ? { doc: doc as unknown as JsonValue } : {})
  };

  const saved = await mutateWithHistory<{
    id: string;
    locale: string;
    sourceHash: string;
    text: string | null;
    doc: JsonValue | null;
  }>(
    context,
    { action: before ? "UPDATE" : "CREATE", entityType: "ContentTranslation", entityLabel, revise: false, before },
    async (tx) =>
      tx.orm.public.ContentTranslation.select("id", "locale", "sourceHash", "text", "doc").upsert({
        create: { locale: body.locale, sourceHash: key.hash, ...data },
        update: { ...data, updatedAt: new Date() },
        conflictOn: ["locale", "sourceHash"]
      })
  );

  return ok({
    translation: { locale: saved.locale, hash: saved.sourceHash, text: saved.text, doc: saved.doc },
    message: `The ${language} is saved.`
  });
});
