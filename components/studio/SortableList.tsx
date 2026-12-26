"use client";

/**
 * A list ordered by hand: the save queue behind it, and the rows with their drag handle and move buttons.
 * The people board and the order of projects both use it; each keeps its own rows' content and words.
 *
 * ORDERING WORKS FROM THE KEYBOARD, NOT ONLY BY DRAGGING. Every row carries "Move up" and "Move down"
 * buttons, and every move is announced through `announcement`, which the caller renders in a status region.
 *
 * THE END-OF-LIST BUTTONS ARE `aria-disabled`, NEVER `disabled`. Browsers blur a control the moment it
 * becomes disabled, so moving a row to the top with the keyboard would drop focus to the document body.
 *
 * THE ORDER IS SAVED IMMEDIATELY AND OPTIMISTICALLY. If the write fails the list snaps back to what the
 * server last agreed to and the failure is named.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, GripVertical } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { asApiClientError } from "@/lib/client/fetcher";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * One arrangement waiting to be saved: the order to send, and the whole list it came from, which is what
 * the screen goes back to if a later save fails.
 */
interface OrderAttempt<Row> {
  ids: string[];
  rows: readonly Row[];
}

export interface ListOrderOptions<Row extends { id: string }, Group extends string> {
  /** The rows as the server sent them. */
  rows: readonly Row[];
  /** Each group is ordered on its own; a list with one order answers the same key for every row. */
  groupOf: (row: Row) => Group;
  /** Sends the complete order of one group. */
  save: (group: Group, ids: string[]) => Promise<unknown>;
  failureTitle: (group: Group) => string;
  moveAnnouncement: (row: Row | undefined, from: number, to: number, count: number, group: Group) => string;
}

export function useListOrder<Row extends { id: string }, Group extends string>({
  rows: serverRows,
  groupOf,
  save,
  failureTitle,
  moveAnnouncement
}: ListOrderOptions<Row, Group>) {
  const router = useRouter();
  const { toast } = useToast();

  const [rows, setRows] = useState<readonly Row[]>(serverRows);

  /**
   * The last arrangement the SERVER agreed to, and what a failed save snaps back to. Not `serverRows`: a
   * successful save asks for a `router.refresh()`, and until that lands the prop still holds the order from
   * before it, so reverting to the prop after a later failure would undo a move that was committed.
   */
  const confirmedRows = useRef<readonly Row[]>(serverRows);

  /**
   * One request in flight per group, and one slot holding that group's LATEST order. Every request carries
   * the complete order, so an older one is not merely redundant but wrong: overlapping requests would leave
   * whichever landed last. Same shape as `PageBuilder`'s `orderBusy`/`orderPending`.
   */
  const orderBusy = useRef(new Set<Group>());
  const orderPending = useRef(new Map<Group, OrderAttempt<Row>>());

  useEffect(() => {
    // A refresh landing mid-drag must not rewind the list: anything queued is NEWER than this payload,
    // and the save that is running will ask for another refresh when it finishes.
    if (orderBusy.current.size > 0 || orderPending.current.size > 0) return;
    setRows(serverRows);
    confirmedRows.current = serverRows;
  }, [serverRows]);

  const [announcement, setAnnouncement] = useState("");
  const [savingGroup, setSavingGroup] = useState<Group | null>(null);

  const pushOrder = useCallback(
    async (group: Group, attempt: OrderAttempt<Row>) => {
      if (orderBusy.current.has(group)) {
        orderPending.current.set(group, attempt);
        return;
      }

      orderBusy.current.add(group);
      setSavingGroup(group);
      try {
        let queued: OrderAttempt<Row> | undefined = attempt;
        let saved = false;

        while (queued) {
          orderPending.current.delete(group);
          try {
            await save(group, queued.ids);
            confirmedRows.current = queued.rows;
            saved = true;
          } catch (thrown) {
            // Anything still queued is dropped too: it was built on the arrangement being thrown away.
            orderPending.current.delete(group);
            setRows(confirmedRows.current);
            toast({
              tone: "error",
              title: failureTitle(group),
              description: asApiClientError(thrown).message
            });
            return;
          }
          queued = orderPending.current.get(group);
        }

        if (saved) router.refresh();
      } finally {
        orderBusy.current.delete(group);
        setSavingGroup(null);
      }
    },
    [router, toast, save, failureTitle]
  );

  const move = useCallback(
    (group: Group, from: number, to: number) => {
      const members = rows.filter((row) => groupOf(row) === group);
      if (from === to) return;
      /**
       * ⚠ BOTH ENDS ARE BOUNDED. `onDragEnd` derives the indexes with `indexOf`, which answers -1 for an id
       * no longer in the list, and `arrayMove(list, -1, to)` quietly moves the LAST row instead and saves it.
       */
      if (from < 0 || from >= members.length) return;
      if (to < 0 || to >= members.length) return;

      const reordered = arrayMove([...members], from, to);
      const moved = members[from];

      // The group is rewritten IN PLACE, so `rows` never holds an order the server never had.
      const queue = [...reordered];
      const nextRows = rows.map((row) => (groupOf(row) === group ? (queue.shift() ?? row) : row));

      setRows(nextRows);
      setAnnouncement(moveAnnouncement(moved, from, to, members.length, group));
      void pushOrder(group, { ids: reordered.map((row) => row.id), rows: nextRows });
    },
    [rows, groupOf, moveAnnouncement, pushOrder]
  );

  return { rows, move, savingGroup, announcement };
}

export interface SortableListProps {
  /** The ids of the rows, in the order shown. */
  ids: readonly string[];
  onMove: (from: number, to: number) => void;
  className?: string;
  children: ReactNode;
}

export function SortableList({ ids, onMove, className, children }: SortableListProps) {
  const sensors = useSensors(
    // Without the distance constraint the pointer sensor claims every press on the grip, and the handle
    // can never be focused by clicking it — which is how a drag handle stops working on a trackpad.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={(event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
      }}
    >
      <SortableContext items={[...ids]} strategy={verticalListSortingStrategy}>
        <ul className={cn("space-y-1.5", className)}>{children}</ul>
      </SortableContext>
    </DndContext>
  );
}

export interface SortableRowProps {
  id: string;
  index: number;
  count: number;
  /** The row's name, as the handle and the move buttons speak it. */
  label: string;
  /** Appended to the spoken position: "3 of 12 in Faculty". */
  groupLabel?: string;
  canReorder: boolean;
  onMove: (from: number, to: number) => void;
  /** Shown after the move buttons, at the end of the row. */
  actions?: ReactNode;
  children: ReactNode;
}

export function SortableRow({
  id,
  index,
  count,
  label,
  groupLabel,
  canReorder,
  onMove,
  actions,
  children
}: SortableRowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled: !canReorder });

  const position = groupLabel ? `${index + 1} of ${count} in ${groupLabel}` : `${index + 1} of ${count}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-line-200 bg-card px-2 py-2",
        // The lift is two signals and only one of them is motion: the shadow moves, the named ring does
        // not. A bare `ring-2` would be stock blue (contract §3).
        isDragging && "relative z-10 shadow-panel ring-2 ring-purple-600/30"
      )}
    >
      {canReorder ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={`Drag to reorder ${label}, currently ${position}`}
          // `touch-none` stops a phone scrolling the page instead of starting the drag.
          className="inline-flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-ink-300 transition hover:text-ink-700 focus-visible:ring-2 focus-visible:ring-purple-600/30"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}

      <span className="w-6 shrink-0 text-xs tabular-nums text-ink-500">{index + 1}</span>

      {children}

      <span className="flex shrink-0 items-center">
        {canReorder ? (
          <>
            <MoveButton
              label={`Move ${label} up, currently ${position}`}
              unavailable={index === 0}
              rotate
              onClick={() => onMove(index, index - 1)}
            />
            <MoveButton
              label={`Move ${label} down, currently ${position}`}
              unavailable={index === count - 1}
              onClick={() => onMove(index, index + 1)}
            />
          </>
        ) : null}

        {actions}
      </span>
    </li>
  );
}

function MoveButton({
  label,
  unavailable,
  rotate = false,
  onClick
}: {
  label: string;
  unavailable: boolean;
  rotate?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={unavailable || undefined}
      onClick={() => {
        if (unavailable) return;
        onClick();
      }}
      className={cn(
        "inline-flex h-8 w-6 items-center justify-center rounded transition focus-visible:ring-2 focus-visible:ring-purple-600/30",
        unavailable
          ? "cursor-default text-ink-300 opacity-50"
          : "text-ink-500 hover:bg-surface-100 hover:text-ink-900"
      )}
    >
      <ChevronDown aria-hidden="true" className={cn("h-4 w-4", rotate && "rotate-180")} />
    </button>
  );
}
