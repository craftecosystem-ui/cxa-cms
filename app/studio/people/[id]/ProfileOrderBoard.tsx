"use client";

import Link from "next/link";

import { post } from "@/lib/client/fetcher";
import type { ContentStatus } from "@/lib/enums";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SortableList, SortableRow, useListOrder } from "@/components/studio/SortableList";

export interface ProfileOrderRow {
  id: string;
  title: string;
  detail: string;
  status: ContentStatus;
}

export interface ProfileOrderBoardProps {
  personId: string;
  list: "projects" | "publications";
  rows: readonly ProfileOrderRow[];
}

const NAMES = {
  projects: { heading: "Projects", href: "/studio/projects", one: "1 project", many: "projects" },
  publications: { heading: "Publications", href: "/studio/publications", one: "1 publication", many: "publications" }
} as const;

export function ProfileOrderBoard({ personId, list, rows: initial }: ProfileOrderBoardProps) {
  const names = NAMES[list];
  const { rows, move, savingGroup, announcement } = useListOrder({
    rows: initial,
    groupOf: () => list,
    save: (_group: string, ids: string[]) => post(`/api/studio/people/${encodeURIComponent(personId)}/order`, { list, ids }),
    failureTitle: () => `The order of ${names.many} has not been saved`,
    moveAnnouncement: (moved: ProfileOrderRow | undefined, from: number, to: number, count: number) =>
      `${moved?.title ?? "That row"} moved from position ${from + 1} to position ${to + 1} of ${count}.`
  });
  const headingId = `profile-order-${list}`;
  const onMove = (from: number, to: number) => move(list, from, to);

  return (
    <section aria-labelledby={headingId}>
      <span role="status" className="sr-only">
        {announcement}
      </span>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={headingId} className="font-display text-sm font-semibold text-ink-900">
          {names.heading}
        </h3>
        <p className="text-xs tabular-nums text-ink-500">
          {rows.length === 1 ? names.one : `${rows.length} ${names.many}`}
          {savingGroup !== null ? " · saving the new order…" : ""}
        </p>
      </div>
      <SortableList ids={rows.map((row) => row.id)} onMove={onMove} className="mt-2">
        {rows.map((row, index) => (
          <SortableRow
            key={row.id}
            id={row.id}
            index={index}
            count={rows.length}
            label={row.title}
            canReorder={rows.length > 1}
            onMove={onMove}
          >
            <span className="min-w-48 flex-1">
              <Link
                href={`${names.href}/${row.id}`}
                className="rounded font-medium text-ink-900 underline-offset-4 transition-colors hover:text-purple-700 hover:underline"
              >
                {row.title}
              </Link>
              {row.detail ? <span className="mt-0.5 block text-xs text-ink-500">{row.detail}</span> : null}
            </span>
            <StatusBadge status={row.status} size="sm" className="shrink-0" />
          </SortableRow>
        ))}
      </SortableList>
    </section>
  );
}
