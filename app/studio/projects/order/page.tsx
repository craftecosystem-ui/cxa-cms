import type { Metadata } from "next";

import { requireStudioCapability } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { canManageContent } from "@/lib/permissions";
import { projectListOrder } from "@/lib/projects/order";
import { HelpText } from "@/components/studio/HelpText";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { ProjectOrderBoard, type ProjectOrderRow } from "./ProjectOrderBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order of projects"
};

/** As many as `app/api/studio/projects/reorder/route.ts` accepts in one request. */
const ORDER_LIMIT = 400;

export default async function StudioProjectOrderPage() {
  await requireStudioCapability(
    canManageContent,
    "Changing the order projects appear in needs editor access or higher. An administrator can raise yours."
  );

  const rows = await db.orm.public.Project.where({ deletedAt: null })
    .with(projectListOrder)
    .limit(ORDER_LIMIT + 1)
    .select("id", "title", "state", "status")
    .include("researchArea", (area) => area.select("title"))
    .all();

  const truncated = rows.length > ORDER_LIMIT;
  const projects: ProjectOrderRow[] = rows.slice(0, ORDER_LIMIT).map((row) => ({
    id: row.id,
    title: row.title,
    state: row.state,
    status: row.status,
    areaTitle: row.researchArea?.title ?? null
  }));

  return (
    <div className="mx-auto w-full max-w-336 space-y-6">
      <StudioPageHeader
        title="Order on the site"
        back={{ href: "/studio/projects", label: "Projects" }}
        breadcrumb={[{ label: "Projects", href: "/studio/projects" }, { label: "Order on the site" }]}
        description="The order the public site lists projects in: the Projects page, related projects and each person's projects. Drag a project, or use the move buttons, and the site shows the new order straight away."
        meta={
          <span className="text-xs tabular-nums text-ink-500">
            {projects.length === 1 ? "1 project" : `${projects.length} projects`}
          </span>
        }
      >
        {truncated ? (
          <HelpText tone="warn" className="mt-3">
            There are more than {ORDER_LIMIT} projects, so only the first {ORDER_LIMIT} are shown here and
            the order cannot be changed while that is true.
          </HelpText>
        ) : null}
      </StudioPageHeader>

      <ProjectOrderBoard
        projects={projects}
        canReorder={!truncated}
        reorderStandDownReason={
          truncated
            ? `The order can only be changed when every project is on screen, and there are more than ${ORDER_LIMIT}.`
            : null
        }
      />
    </div>
  );
}
