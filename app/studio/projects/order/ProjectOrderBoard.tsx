"use client";

import Link from "next/link";
import { FlaskConical, Plus } from "lucide-react";

import { post } from "@/lib/client/fetcher";
import type { ContentStatus, ProjectStatus } from "@/lib/enums";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { HelpText } from "@/components/studio/HelpText";
import { SortableList, SortableRow, useListOrder } from "@/components/studio/SortableList";
import { STAGE } from "../ProjectTable";

export interface ProjectOrderRow {
  id: string;
  title: string;
  state: ProjectStatus;
  status: ContentStatus;
  areaTitle: string | null;
}

export interface ProjectOrderBoardProps {
  projects: readonly ProjectOrderRow[];
  canReorder: boolean;
  /** Why ordering is off, in words. Required whenever `canReorder` is false. */
  reorderStandDownReason: string | null;
}

const EVERY_PROJECT = "projects";

const everyProject = () => EVERY_PROJECT;

const saveOrder = (_group: string, ids: string[]) => post("/api/studio/projects/reorder", { ids });

const orderNotSaved = () => "The order of projects has not been saved";

const projectMoved = (moved: ProjectOrderRow | undefined, from: number, to: number, count: number) =>
  `${moved?.title ?? "That project"} moved from position ${from + 1} to position ${to + 1} of ${count}.`;

export function ProjectOrderBoard({ projects, canReorder, reorderStandDownReason }: ProjectOrderBoardProps) {
  const { rows, move, savingGroup, announcement } = useListOrder({
    rows: projects,
    groupOf: everyProject,
    save: saveOrder,
    failureTitle: orderNotSaved,
    moveAnnouncement: projectMoved
  });

  if (rows.length === 0) {
    return (
      <EmptyState
        headingLevel={2}
        icon={FlaskConical}
        title="No projects have been added yet"
        description="Once there are projects, this is where you set the order the public site lists them in."
        action={
          <LinkButton href="/studio/projects/new" icon={Plus}>
            New project
          </LinkButton>
        }
      />
    );
  }

  const onMove = (from: number, to: number) => move(EVERY_PROJECT, from, to);

  return (
    <div className="space-y-4">
      <span role="status" className="sr-only">
        {announcement}
      </span>

      {!canReorder && reorderStandDownReason !== null ? (
        <HelpText>{reorderStandDownReason}</HelpText>
      ) : (
        <HelpText>
          Every project is here, drafts included, because the order is one list for the whole site. Search
          and filters stay on the list of projects. A draft takes its place on the site once it is published.
        </HelpText>
      )}

      <section aria-labelledby="project-order-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="project-order-heading" className="font-display text-base font-semibold text-ink-900">
            First to last
          </h2>
          <p className="text-xs tabular-nums text-ink-500">
            {rows.length === 1 ? "1 project" : `${rows.length} projects`}
            {savingGroup !== null ? " · saving the new order…" : ""}
          </p>
        </div>

        <SortableList ids={rows.map((row) => row.id)} onMove={onMove} className="mt-2">
          {rows.map((project, index) => {
            const stage = STAGE[project.state];
            return (
              <SortableRow
                key={project.id}
                id={project.id}
                index={index}
                count={rows.length}
                label={project.title}
                canReorder={canReorder}
                onMove={onMove}
              >
                <span className="min-w-48 flex-1">
                  <Link
                    href={`/studio/projects/${project.id}`}
                    className="rounded font-medium text-ink-900 underline-offset-4 transition-colors hover:text-purple-700 hover:underline"
                  >
                    {project.title}
                  </Link>
                  <span className="mt-0.5 block truncate text-xs text-ink-500">
                    {project.areaTitle ?? "Not filed under a research area"}
                  </span>
                </span>

                <Badge tone={stage.tone} size="sm" icon={stage.icon} className="shrink-0">
                  {stage.label}
                </Badge>

                <StatusBadge status={project.status} size="sm" className="shrink-0" />
              </SortableRow>
            );
          })}
        </SortableList>
      </section>
    </div>
  );
}
