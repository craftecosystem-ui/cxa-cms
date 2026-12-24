"use client";

import { useState, type FormEvent } from "react";
import { UserPlus, X } from "lucide-react";

import { asApiClientError, del, post } from "@/lib/client/fetcher";
import type { ContributorRow } from "@/lib/verticals";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";
import { FormSection } from "@/components/studio/FormSection";
import { HelpText } from "@/components/studio/HelpText";

interface ContributorsResponse {
  items: ContributorRow[];
  message: string;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ContributorsPanel({
  areaId,
  areaTitle,
  initialItems
}: {
  areaId: string;
  areaTitle: string;
  initialItems: ContributorRow[];
}) {
  const confirm = useConfirm();
  const { toast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const endpoint = `/api/studio/research/${encodeURIComponent(areaId)}/contributors`;

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email.trim().length === 0) return;
    setBusy("add");
    setError(null);
    try {
      const result = await post<ContributorsResponse>(endpoint, { email: email.trim() });
      setItems(result.items);
      setEmail("");
      toast({ tone: "success", title: "Contributor added", description: result.message });
    } catch (thrown) {
      setError(asApiClientError(thrown).message);
    } finally {
      setBusy(null);
    }
  }

  async function remove(row: ContributorRow) {
    const who = row.name ?? row.email;
    const agreed = await confirm({
      title: `Remove ${who} from ${areaTitle}?`,
      body: (
        <p>
          {row.kind === "invite"
            ? "The invitation is withdrawn. Their account, once made, will not include this area."
            : "They can no longer draft or edit this area's work. Nothing they wrote is changed."}
        </p>
      ),
      confirmLabel: "Remove",
      tone: "danger"
    });
    if (!agreed) return;
    setBusy(row.id);
    setError(null);
    try {
      const result = await del<ContributorsResponse>(`${endpoint}/${encodeURIComponent(row.id)}`);
      setItems(result.items);
      toast({ tone: "success", title: "Contributor removed", description: result.message });
    } catch (thrown) {
      setError(asApiClientError(thrown).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <FormSection
      id="contributors"
      title="Studio contributors"
      description="People who may draft and edit this area's projects, publications, news and events in the studio. They cannot publish; an editor does."
      className="mt-6"
    >
      {items.length === 0 ? (
        <p className="text-sm text-ink-500">Nobody contributes to this area yet.</p>
      ) : (
        <ul className="divide-y divide-line-200 rounded-md border border-line-200 bg-card">
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 text-sm font-medium wrap-anywhere text-ink-900">{row.name ?? row.email}</span>
                  {row.kind === "invite" ? (
                    <Badge tone="warn" size="sm">
                      Invited
                    </Badge>
                  ) : row.roleLabel ? (
                    <Badge size="sm">{row.roleLabel}</Badge>
                  ) : null}
                  {row.kind === "contributor" && !row.active ? (
                    <Badge tone="error" size="sm">
                      Suspended
                    </Badge>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-xs wrap-anywhere text-ink-500">
                  {row.name ? `${row.email} · ` : ""}
                  {row.kind === "invite" ? "Joins at first sign-in · " : ""}
                  Added {dateFormatter.format(new Date(row.addedAt))}
                  {row.addedBy ? ` by ${row.addedBy}` : ""}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={X}
                isLoading={busy === row.id}
                disabled={busy !== null}
                onClick={() => void remove(row)}
                aria-label={`Remove ${row.name ?? row.email}`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={(event) => void add(event)} className="mt-4 flex flex-wrap items-end gap-2.5">
        <label className="min-w-64 flex-1">
          <span className="field-label">Add by email</span>
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@iitkgp.ac.in"
            autoComplete="off"
            className="mt-1.5"
          />
        </label>
        <Button type="submit" icon={UserPlus} isLoading={busy === "add"} disabled={busy !== null || email.trim().length === 0}>
          Add contributor
        </Button>
      </form>
      <HelpText className="mt-2">
        Someone without a studio account yet is invited and joins when their account is made.
      </HelpText>
      {error ? (
        <HelpText tone="error" className="mt-2">
          {error}
        </HelpText>
      ) : null}
    </FormSection>
  );
}
