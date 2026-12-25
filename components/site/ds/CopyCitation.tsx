"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

import { useHydrated } from "@/lib/client/useHydrated";
import { copyText } from "@/lib/clipboard";

export interface CopyCitationCopy {
  label: string;
  done: string;
  failed: string;
  lang?: "en";
}

type CopyState = "idle" | "done" | "failed";

export function CopyCitation({ copy }: { copy: CopyCitationCopy }) {
  const button = useRef<HTMLButtonElement | null>(null);
  const ready = useHydrated();
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2400);
    return () => window.clearTimeout(timer);
  }, [state]);

  const onCopy = async () => {
    const root = button.current?.closest<HTMLElement>("[data-citer]");
    if (!root) return;
    const chosen = root.querySelector<HTMLInputElement>("input[data-cite-select]:checked")?.value;
    const panel = chosen
      ? root.querySelector<HTMLElement>(`[data-cite="${CSS.escape(chosen)}"]`)
      : root.querySelector<HTMLElement>("[data-cite]");
    const text = panel?.textContent ?? "";
    if (!text) return;
    setState((await copyText(text)) ? "done" : "failed");
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        hidden={!ready}
        onClick={onCopy}
        className="ds-btn is-gho"
        lang={copy.lang}
      >
        {state === "done" ? <Check aria-hidden="true" className="ds-ic is-sm" /> : <Copy aria-hidden="true" className="ds-ic is-sm" />}
        {copy.label}
      </button>
      <span role="status" className="ds-sr" lang={copy.lang}>
        {state === "done" ? copy.done : state === "failed" ? copy.failed : ""}
      </span>
    </>
  );
}
