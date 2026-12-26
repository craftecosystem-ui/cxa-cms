"use client";

/**
 * The people board — one list per group, ordered by hand.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * NOT A `DataTable`, AND THE REASON IS THE ORDERING. A person's position inside their group is
 * editorial — a head of department goes above a research assistant, whatever their names are — so the
 * screen has to be a set of ordered lists rather than a sortable table. A table whose rows could be
 * dragged AND sorted by a column heading would be two orders fighting over one list.
 *
 * THE ORDERING ITSELF — the save queue, the drag handle, the keyboard moves and their announcements — is
 * `components/studio/SortableList.tsx`, shared with the order of projects.
 *
 * ⚠ DRAGGING CANNOT MOVE SOMEBODY INTO ANOTHER GROUP. Each group is its own list. A person's group is a
 * field on their profile, and changing it by dropping a row somewhere would rewrite a fact about their
 * job through a gesture meant to change a running order. The screen says so rather than leaving the
 * reader to discover it by trying.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ContentStatus, PersonKind } from "@/lib/enums";
import { EyeOff, PencilLine, Plus, SearchX, Trash2, UserRound } from "lucide-react";

import { asApiClientError, del, patch, post } from "@/lib/client/fetcher";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { MediaImage } from "@/components/ui/MediaImage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { PERSON_KIND_GROUPS, PERSON_KIND_ORDER } from "@/lib/people/groups";
import { HelpText } from "@/components/studio/HelpText";
import { RowActions } from "@/components/studio/RowActions";
import { SortableList, SortableRow, useListOrder } from "@/components/studio/SortableList";

export interface PersonRow {
  id: string;
  name: string;
  slug: string;
  kind: PersonKind;
  designation: string | null;
  department: string | null;
  /** False hides them from the listings while their profile page still exists. */
  isVisible: boolean;
  sortOrder: number;
  status: ContentStatus;
  projectCount: number;
  publicationCount: number;
  photo: MediaLike | null;
  /**
   * The portrait's per-screen framing, resolved on the SERVER.
   *
   * It arrives resolved because the alternate photographs a framing names are ids in a JSONB column that
   * no relation joins, so only the page's own query can fetch them (lib/media/framing.ts) — and this board
   * runs in the browser. The avatar is small, which is not a reason to leave the framing behind: an editor
   * looking at this list at a given width should see what the site draws at that width.
   */
  picture: Picture | null;
}

export interface PeopleBoardProps {
  people: readonly PersonRow[];
  /**
   * True when a search or a filter is narrowing the roster. "Nobody matches this search" and "nobody
   * has been added yet" are different situations with different remedies, and an empty screen that does
   * not say which one it is reads as a fault.
   */
  filtered: boolean;
  canReorder: boolean;
  /** Why ordering is off, in words. Required whenever `canReorder` is false. */
  reorderStandDownReason: string | null;
  canDelete: boolean;
  canPublish: boolean;
}

const ENDPOINT = {
  detail: (id: string) => `/api/studio/people/${encodeURIComponent(id)}`,
  reorder: "/api/studio/people/reorder"
} as const;

const RETENTION_DAYS = 30;

const kindOf = (row: PersonRow): PersonKind => row.kind;

const saveOrder = (kind: PersonKind, ids: string[]) => post(ENDPOINT.reorder, { kind, ids });

const orderNotSaved = (kind: PersonKind) =>
  `The order of ${PERSON_KIND_GROUPS[kind].toLowerCase()} has not been saved`;

const personMoved = (
  moved: PersonRow | undefined,
  from: number,
  to: number,
  count: number,
  kind: PersonKind
) =>
  `${moved?.name ?? "That person"} moved from position ${from + 1} to position ${to + 1} of ${count} in ${PERSON_KIND_GROUPS[kind]}.`;

export function PeopleBoard({
  people,
  filtered,
  canReorder,
  reorderStandDownReason,
  canDelete,
  canPublish
}: PeopleBoardProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const { toast } = useToast();

  const { rows, move, savingGroup: savingKind, announcement } = useListOrder({
    rows: people,
    groupOf: kindOf,
    save: saveOrder,
    failureTitle: orderNotSaved,
    moveAnnouncement: personMoved
  });

  const groups = useMemo(
    () =>
      PERSON_KIND_ORDER.map((kind) => ({
        kind,
        members: rows.filter((row) => row.kind === kind)
      })).filter((group) => group.members.length > 0),
    [rows]
  );

  const askAndDelete = useCallback(
    async (person: PersonRow) => {
      const attached = person.projectCount + person.publicationCount;

      const agreed = await confirm({
        title: `Delete the profile for “${person.name}”?`,
        body: (
          <>
            <p>
              It will move to the recycle bin, where an administrator can restore it for{" "}
              {RETENTION_DAYS} days. The profile disappears from the public site straight away.
            </p>
            {attached > 0 ? (
              <p className="mt-2">
                {person.name} is named on{" "}
                {person.projectCount === 1 ? "1 project" : `${person.projectCount} projects`} and{" "}
                {person.publicationCount === 1
                  ? "1 publication"
                  : `${person.publicationCount} publications`}
                . Those records are not deleted, and the author lines on the publications are unchanged —
                the printed credit is a separate field and never comes from a profile. What goes is the
                link that put this publication on their page.
              </p>
            ) : null}
            <p className="mt-2">
              If they have simply left the Centre, changing their group to Alumni keeps the record
              instead.
            </p>
          </>
        ),
        confirmLabel: "Move to recycle bin",
        cancelLabel: "Keep the profile",
        tone: "danger"
      });
      if (!agreed) return;

      try {
        await del(ENDPOINT.detail(person.id));
        toast({
          tone: "success",
          title: `The profile for “${person.name}” is in the recycle bin`,
          description: `An administrator can restore it for the next ${RETENTION_DAYS} days.`
        });
        router.refresh();
      } catch (thrown) {
        toast({
          tone: "error",
          title: "The profile has not been deleted",
          description: asApiClientError(thrown).message
        });
      }
    },
    [confirm, router, toast]
  );

  const archive = useCallback(
    async (person: PersonRow) => {
      const agreed = await confirm({
        title: `Take the profile for “${person.name}” off the public site?`,
        body: (
          <p>
            It stays in the studio as an archived record and can be published again at any time. Anyone
            following a link to it will see a “page not found”.
          </p>
        ),
        confirmLabel: "Take it off the site",
        cancelLabel: "Leave it published"
      });
      if (!agreed) return;

      try {
        await patch(ENDPOINT.detail(person.id), { status: "ARCHIVED" });
        toast({ tone: "success", title: `“${person.name}” is no longer on the public site` });
        router.refresh();
      } catch (thrown) {
        toast({
          tone: "error",
          title: "It is still published",
          description: asApiClientError(thrown).message
        });
      }
    },
    [confirm, router, toast]
  );

  if (rows.length === 0) {
    return (
      <EmptyState
        headingLevel={2}
        icon={filtered ? SearchX : UserRound}
        title={filtered ? "Nobody matches these filters" : "No profiles have been added yet"}
        description={
          filtered
            ? "Clear the filters above to see the whole roster. A search looks at the name, the job title, the department and the email address."
            : "A profile is how somebody appears on the public site. Faculty, scientists, students, staff, visitors and alumni all live here, each in their own group."
        }
        action={
          filtered ? null : (
            <LinkButton href="/studio/people/new" icon={Plus}>
              New profile
            </LinkButton>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Mounted in both states so the region is registered before its content ever changes. */}
      <span role="status" className="sr-only">
        {announcement}
      </span>

      {!canReorder && reorderStandDownReason !== null ? (
        <HelpText>{reorderStandDownReason}</HelpText>
      ) : (
        <HelpText>
          Drag a name, or use the move buttons, to change the order within a group. The new order is
          saved straight away. Dragging cannot move somebody into another group — their group is a field
          on their own profile.
        </HelpText>
      )}

      {groups.map((group) => (
        <section key={group.kind} aria-labelledby={`group-${group.kind}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2
              id={`group-${group.kind}`}
              className="font-display text-base font-semibold text-ink-900"
            >
              {PERSON_KIND_GROUPS[group.kind]}
            </h2>
            <p className="text-xs tabular-nums text-ink-500">
              {group.members.length === 1 ? "1 person" : `${group.members.length} people`}
              {savingKind === group.kind ? " · saving the new order…" : ""}
            </p>
          </div>

          <SortableList
            ids={group.members.map((member) => member.id)}
            onMove={(from, to) => move(group.kind, from, to)}
            className="mt-2"
          >
            {group.members.map((member, index) => (
              <PersonBoardRow
                key={member.id}
                person={member}
                index={index}
                count={group.members.length}
                groupLabel={PERSON_KIND_GROUPS[group.kind]}
                canReorder={canReorder}
                canDelete={canDelete}
                canPublish={canPublish}
                onMove={(from, to) => move(group.kind, from, to)}
                onDelete={() => void askAndDelete(member)}
                onArchive={() => void archive(member)}
                onOpen={() => router.push(`/studio/people/${member.id}`)}
              />
            ))}
          </SortableList>
        </section>
      ))}
    </div>
  );
}

interface PersonBoardRowProps {
  person: PersonRow;
  index: number;
  count: number;
  groupLabel: string;
  canReorder: boolean;
  canDelete: boolean;
  canPublish: boolean;
  onMove: (from: number, to: number) => void;
  onDelete: () => void;
  onArchive: () => void;
  onOpen: () => void;
}

function PersonBoardRow({
  person,
  index,
  count,
  groupLabel,
  canReorder,
  canDelete,
  canPublish,
  onMove,
  onDelete,
  onArchive,
  onOpen
}: PersonBoardRowProps) {
  return (
    <SortableRow
      id={person.id}
      index={index}
      count={count}
      label={person.name}
      groupLabel={groupLabel}
      canReorder={canReorder}
      onMove={onMove}
      actions={
        <RowActions
          subject={person.name}
          actions={[
            {
              id: "edit",
              label: "Open this profile",
              icon: PencilLine,
              onSelect: onOpen
            },
            {
              id: "view",
              label: "Open on the public site",
              icon: UserRound,
              disabled: person.status !== "PUBLISHED",
              description:
                person.status === "PUBLISHED"
                  ? undefined
                  : "The profile is not on the public site yet.",
              onSelect: () => window.open(`/people/${person.slug}`, "_blank", "noopener,noreferrer")
            },
            {
              id: "archive",
              label: "Take off the public site",
              icon: EyeOff,
              show: canPublish,
              disabled: person.status !== "PUBLISHED",
              onSelect: onArchive
            },
            {
              id: "delete",
              label: "Move to recycle bin",
              icon: Trash2,
              tone: "danger",
              show: canDelete,
              onSelect: onDelete
            }
          ]}
        />
      }
    >
      <MediaImage
        media={person.photo}
        picture={person.picture}
        // Decorative: the name is right beside it.
        alt=""
        aspect={1}
        rounded="sm"
        sizes="48px"
        className="h-11 w-11 shrink-0"
      />

      <span className="min-w-48 flex-1">
        <Link
          href={`/studio/people/${person.id}`}
          className="rounded font-medium text-ink-900 underline-offset-4 transition-colors hover:text-purple-700 hover:underline"
        >
          {person.name}
        </Link>
        {/*
          ⚠ THIS LINE IS CLIPPED BY CSS, AND IT IS THE ONE PLACE ON EITHER SIDE OF THE PRODUCT THAT
          SHOULD BE. The site cuts a department in the STRING with `truncateWords`, because a clamp
          hides the tail from a sighted reader while a screen reader announces all 199 characters of it
          and the two then disagree about what the card says (components/site/EntityCard.tsx). Here that
          disagreement is the feature: this is the screen an editor uses to find WHICH spelling of a
          department a row carries, and text cut on the server is gone from the page — not clipped, not
          in the DOM, not findable with the browser's own find-in-page, not readable aloud. Keeping
          department names consistent is done HERE, by reading them, and a board that shortened the
          evidence would hide the thing somebody came to this screen to check.

          `truncate` keeps every row one line tall, which is what makes thirty of them scannable, and
          the join puts the designation FIRST so the half that survives the clip is the half that says
          what this person does. The value in full is one click away in the editor beside it.
        */}
        <span className="mt-0.5 block truncate text-xs text-ink-500">
          {[person.designation, person.department].filter(Boolean).join(" · ") || "No job title"}
        </span>
      </span>

      <span className="hidden shrink-0 text-xs tabular-nums text-ink-500 lg:block">
        {person.projectCount === 1 ? "1 project" : `${person.projectCount} projects`}
        <span aria-hidden="true"> · </span>
        {person.publicationCount === 1
          ? "1 publication"
          : `${person.publicationCount} publications`}
      </span>

      {!person.isVisible ? (
        // A word and a glyph, never a colour alone (contract §11).
        <Badge tone="warn" size="sm" icon={EyeOff} className="shrink-0">
          Not in the lists
        </Badge>
      ) : null}

      <StatusBadge status={person.status} size="sm" className="shrink-0" />
    </SortableRow>
  );
}
