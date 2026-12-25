import type { SectionType } from "@/lib/enums";
import type { PageSection } from "@/lib/models";

import { assertSameOrigin, ok, route } from "@/lib/api";
import { requireCapability } from "@/lib/auth/current-user";
import { canAuthor } from "@/lib/permissions";
import { galleryRowsFor, resolveSectionDataOrThrow, showcaseFor, type ResolvedSectionData } from "@/lib/sections/resolve";
import { parseSectionData } from "@/lib/sections/schema";
import { parseStudioJson } from "@/lib/studio/crud";
import { z } from "@/lib/zod";

export const dynamic = "force-dynamic";

const SHOWCASE_TYPES = [
  "RESEARCH_SHOWCASE",
  "PROJECT_SHOWCASE",
  "PEOPLE_SHOWCASE",
  "PUBLICATION_LIST",
  "NEWS_SHOWCASE",
  "EVENT_SHOWCASE",
  "PARTNER_LOGOS",
  "DOWNLOADS",
  "GALLERY",
  "CRAFT_EXPLORER"
] as const satisfies readonly SectionType[];

const Body = z.object({
  type: z.enum(SHOWCASE_TYPES),
  data: z.record(z.string(), z.unknown())
});

const SECTION_ID = "showcase-check";

function shownIds(type: (typeof SHOWCASE_TYPES)[number], resolved: ResolvedSectionData): string[] {
  const ids = (rows: readonly { id: string }[]) => rows.map((row) => row.id);
  switch (type) {
    case "RESEARCH_SHOWCASE":
      return ids(showcaseFor(resolved.research, SECTION_ID).rows);
    case "PROJECT_SHOWCASE":
      return ids(showcaseFor(resolved.projects, SECTION_ID).rows);
    case "PEOPLE_SHOWCASE":
      return ids(showcaseFor(resolved.people, SECTION_ID).rows);
    case "PUBLICATION_LIST":
      return ids(showcaseFor(resolved.publications, SECTION_ID).rows);
    case "NEWS_SHOWCASE":
      return ids(showcaseFor(resolved.news, SECTION_ID).rows);
    case "EVENT_SHOWCASE":
      return ids(showcaseFor(resolved.events, SECTION_ID).rows);
    case "PARTNER_LOGOS":
      return ids(showcaseFor(resolved.partners, SECTION_ID).rows);
    case "DOWNLOADS":
      return ids(showcaseFor(resolved.files, SECTION_ID).rows);
    case "CRAFT_EXPLORER":
      return ids(showcaseFor(resolved.crafts, SECTION_ID).rows);
    case "GALLERY": {
      const gallery = galleryRowsFor(resolved, SECTION_ID);
      return [...ids(gallery.albums), ...ids(gallery.images)];
    }
  }
}

/**
 * Which of a hand-picked showcase's ids the public page would draw, answered by the same resolver the
 * page renders with, so the studio form can name the ones the site leaves out (unpublished, outside
 * their dates, withdrawn, filtered out or deleted). The block is not saved; the limit is lifted to the
 * length of the list, because the question is which ids resolve, not how many cards fit.
 */
export const POST = route(async (request: Request) => {
  assertSameOrigin(request);
  await requireCapability(
    canAuthor,
    "Choosing which records to show needs author access or higher. An administrator can raise yours."
  );

  const body = await parseStudioJson(request, Body);
  const picked = Array.isArray(body.data.ids) ? body.data.ids.filter((id): id is string => typeof id === "string") : [];
  if (body.data.mode !== "manual" || picked.length === 0) return ok({ checked: false, shownIds: [], droppedIds: [] });

  const data = { ...body.data, limit: picked.length };
  if (!parseSectionData(body.type, data).ok) return ok({ checked: false, shownIds: [], droppedIds: [] });

  const now = new Date();
  const section = {
    id: SECTION_ID,
    pageId: SECTION_ID,
    type: body.type,
    position: 0,
    label: null,
    data,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  } as PageSection;

  const resolved = await resolveSectionDataOrThrow([section]);
  const shown = new Set(shownIds(body.type, resolved));
  return ok({
    checked: true,
    shownIds: picked.filter((id) => shown.has(id)),
    droppedIds: picked.filter((id) => !shown.has(id))
  });
});
