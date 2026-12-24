"use client";

import { useState } from "react";
import { ArrowRight, Check, Undo2, X } from "lucide-react";
import { asApiClientError, del, post } from "@/lib/client/fetcher";
import type { PendingEditView } from "@/lib/pending-edits";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { FormSection } from "@/components/studio/FormSection";
import { HelpText } from "@/components/studio/HelpText";

export const OWN_HELD_NOTICE =
  "Your changes are waiting for an editor. The form shows them; the site keeps the published version until an editor publishes them.";

export const REVIEW_HOLD_NOTICE =
  "This is published, so Save sends your changes to an editor. The site keeps showing the published version until they publish them.";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata"
});

export function changedFields(before: unknown, after: Record<string, unknown>): Record<string, unknown> {
  const previous = (before ?? {}) as Record<string, unknown>;
  const changed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(after)) {
    if (JSON.stringify(value) !== JSON.stringify(previous[key])) changed[key] = value;
  }
  return changed;
}

export function PendingEditPanel({
  view,
  canDecide,
  formShowsHeld = false
}: {
  view: PendingEditView;
  canDecide: boolean;
  formShowsHeld?: boolean;
}) {
  const confirm = useConfirm();
  const { toast } = useToast();
  const [busy, setBusy] = useState<"publish" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endpoint = `/api/studio/pending-edits/${encodeURIComponent(view.id)}`;
  const who = view.authorIsViewer ? "You" : (view.authorName ?? "A contributor");
  const count = view.fields.length === 1 ? "1 field" : `${view.fields.length} fields`;
  const withdraws = !canDecide && view.authorIsViewer;

  async function publish() {
    const agreed = await confirm({
      title: `Publish these changes to the ${view.noun}?`,
      body: (
        <p>
          {view.liveMovedOn
            ? `The published ${view.noun} has been saved since these changes were made. Publishing writes these fields over it.`
            : `The ${view.noun} on the site takes these ${count} straight away.`}
        </p>
      ),
      confirmLabel: "Publish changes"
    });
    if (!agreed) return;
    setBusy("publish");
    setError(null);
    try {
      const result = await post<{ message: string }>(endpoint);
      toast({ tone: "success", title: "Changes published", description: result.message });
      window.location.reload();
    } catch (thrown) {
      setError(asApiClientError(thrown).message);
      setBusy(null);
    }
  }

  async function discard() {
    const agreed = await confirm({
      title: withdraws ? "Withdraw your changes?" : "Discard these changes?",
      body: <p>{`The ${view.noun} stays exactly as it is published. The changes are not kept anywhere else.`}</p>,
      confirmLabel: withdraws ? "Withdraw" : "Discard",
      tone: "danger"
    });
    if (!agreed) return;
    setBusy("discard");
    setError(null);
    try {
      const result = await del<{ message: string }>(endpoint);
      toast({ tone: "success", title: withdraws ? "Changes withdrawn" : "Changes discarded", description: result.message });
      window.location.reload();
    } catch (thrown) {
      setError(asApiClientError(thrown).message);
      setBusy(null);
    }
  }

  if (withdraws && formShowsHeld) {
    return (
      <div id="pending-changes" className="mb-6 rounded-md border border-line-200 bg-surface-50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="min-w-0 text-sm text-ink-700">{OWN_HELD_NOTICE}</p>
          <Button
            size="sm"
            variant="ghost"
            icon={Undo2}
            isLoading={busy === "discard"}
            disabled={busy !== null}
            onClick={() => void discard()}
          >
            Withdraw
          </Button>
        </div>
        {error ? (
          <HelpText tone="error" className="mt-2">
            {error}
          </HelpText>
        ) : null}
      </div>
    );
  }

  return (
    <FormSection
      id="pending-changes"
      className="mb-6"
      title={canDecide ? "Changes waiting for you" : "Changes waiting for an editor"}
      description={`${who} changed ${count} on ${dateFormatter.format(new Date(view.updatedAt))}. The site shows the published ${view.noun} until an editor publishes them.`}
      actions={<Badge tone="warn">For review</Badge>}
    >
      {view.fileNote && canDecide ? <HelpText className="mb-3">{view.fileNote}</HelpText> : null}
      {view.liveMovedOn ? (
        <HelpText tone="warn" className="mb-3">
          {`The published ${view.noun} has been saved since. Publishing writes these fields over it.`}
        </HelpText>
      ) : null}
      <dl className="divide-y divide-line-200 rounded-md border border-line-200 bg-card">
        {view.fields.map((field) => (
          <div key={field.key} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
            <dt className="text-sm font-medium text-ink-900">{field.label}</dt>
            <dd className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
              <span className="text-ink-500 line-through decoration-ink-300 wrap-anywhere">{field.published}</span>
              <ArrowRight aria-label="becomes" className="h-3.5 w-3.5 shrink-0 text-ink-500" />
              <span className="text-ink-900 wrap-anywhere">{field.proposed}</span>
            </dd>
          </div>
        ))}
      </dl>
      {canDecide || withdraws ? (
        <div className="mt-4 flex flex-wrap gap-3">
          {canDecide ? (
            <Button icon={Check} isLoading={busy === "publish"} disabled={busy !== null} onClick={() => void publish()}>
              Publish changes
            </Button>
          ) : null}
          <Button
            variant={canDecide ? "ghost" : "secondary"}
            icon={canDecide ? X : Undo2}
            isLoading={busy === "discard"}
            disabled={busy !== null}
            onClick={() => void discard()}
          >
            {canDecide ? "Discard" : "Withdraw changes"}
          </Button>
        </div>
      ) : null}
      {error ? (
        <HelpText tone="error" className="mt-2">
          {error}
        </HelpText>
      ) : null}
    </FormSection>
  );
}
