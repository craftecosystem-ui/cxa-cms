"use client";

import { useMemo } from "react";

import { useResource } from "@/lib/client/useResource";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { HelpText } from "@/components/studio/HelpText";
import { lookupResolvePath, type LookupItem, type LookupResponse } from "@/components/studio/fields/EntityPicker";

export interface PersonRoleValue {
  personId: string;
  role: string;
}

/**
 * What each person does on the project or research area.
 *
 * The names are resolved through the SAME lookup endpoint the picker above uses, rather than being
 * passed down from the server: one source for the strings, and a person added a moment ago shows their
 * name here without the page being reloaded. A row whose person cannot be resolved says so — a name
 * that silently disappeared from a list is indistinguishable from one nobody added (contract §1.6).
 */
export function PersonRoles({
  members,
  onRoleChange,
  noun = "project",
  placeholder = "Principal investigator"
}: {
  members: readonly PersonRoleValue[];
  onRoleChange: (personId: string, role: string) => void;
  noun?: string;
  placeholder?: string;
}) {
  const ids = useMemo(() => members.map((member) => member.personId), [members]);
  const resolved = useResource<LookupResponse>(lookupResolvePath("person", ids));

  const byId = useMemo(() => {
    const map = new Map<string, LookupItem>();
    for (const item of resolved.data?.items ?? []) map.set(item.id, item);
    return map;
  }, [resolved.data]);

  if (members.length === 0) return null;

  const settled = resolved.data !== null && !resolved.isLoading && resolved.error === null;

  return (
    <div className="min-w-0">
      <span className="field-label">What each person does</span>
      <p className="mt-1 text-xs leading-relaxed text-ink-500">
        Optional, and shown under each name on the {noun}&rsquo;s page. Leave a row empty and only the
        name is shown. The order is the one set in the list above.
      </p>

      <ul className="mt-2 space-y-2">
        {members.map((member, index) => {
          const person = byId.get(member.personId);
          const missing = settled && person === undefined;
          const name = person?.title ?? null;

          return (
            <li
              key={member.personId}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-card px-3 py-2",
                missing ? "border-amber-800/40 bg-amber-100" : "border-line-200"
              )}
            >
              <span className="shrink-0 text-xs tabular-nums text-ink-500">{index + 1}</span>

              <span className="min-w-40 flex-1 text-sm text-ink-900">
                {name ??
                  (missing
                    ? "This person has been deleted, so this row will be ignored"
                    : "Looking up this person…")}
              </span>

              <Input
                value={member.role}
                onChange={(event) => onRoleChange(member.personId, event.target.value)}
                placeholder={placeholder}
                aria-label={`What ${name ?? `person ${index + 1}`} does on this ${noun}`}
                className="min-w-48 flex-1"
              />
            </li>
          );
        })}
      </ul>

      {resolved.error !== null ? (
        <HelpText tone="error" className="mt-2">
          {resolved.error.message} The names cannot be listed until that is fixed — nothing has been
          lost, and the roles you have typed are still here.
        </HelpText>
      ) : null}
    </div>
  );
}
