"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { PencilLine } from "lucide-react";

const SESSION_HINT = "cxa_session_hint";
const JSON_REQUEST: RequestInit = {
  method: "GET",
  credentials: "same-origin",
  cache: "no-store",
  headers: { accept: "application/json" }
};

async function refreshSession(): Promise<boolean> {
  const response = await fetch("/api/auth/refresh", { ...JSON_REQUEST, method: "POST" });
  return response.ok;
}

interface EditLink {
  href: string;
  label: string;
}

function hasSessionHint(): boolean {
  return document.cookie
    .split(";")
    .some((part) => {
      const [name, value] = part.trim().split("=");
      return name === SESSION_HINT && Boolean(value);
    });
}

async function fetchEditLink(path: string): Promise<EditLink | null> {
  const url = `/api/studio/edit-link?path=${encodeURIComponent(path)}`;
  let response = await fetch(url, JSON_REQUEST);
  if (response.status === 401) {
    if (!(await refreshSession())) return null;
    response = await fetch(url, JSON_REQUEST);
  }
  if (!response.ok) return null;
  const body: unknown = await response.json().catch(() => null);
  if (typeof body !== "object" || body === null) return null;
  const { href, label } = body as { href?: unknown; label?: unknown };
  if (typeof href !== "string" || !href.startsWith("/studio")) return null;
  return { href, label: typeof label === "string" ? label : "Edit in studio" };
}

function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const handle = window.requestIdleCallback(run, { timeout: 2500 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = window.setTimeout(run, 1200);
  return () => window.clearTimeout(handle);
}

export function EditInStudio() {
  const pathname = usePathname();
  const [link, setLink] = useState<{ path: string; value: EditLink } | null>(null);

  useEffect(() => {
    if (!pathname || !hasSessionHint()) return;
    let live = true;
    const cancel = whenIdle(() => {
      fetchEditLink(pathname)
        .then((value) => {
          if (live && value) setLink({ path: pathname, value });
        })
        .catch(() => undefined);
    });
    return () => {
      live = false;
      cancel();
    };
  }, [pathname]);

  if (!link || link.path !== pathname) return null;

  return (
    <a
      href={link.value.href}
      className="fixed bottom-4 left-4 z-48 inline-flex min-h-10 items-center gap-2 rounded-full border border-line-200 bg-card px-4 py-2 text-sm font-medium text-ink-800 shadow-panel transition hover:border-purple-300 hover:text-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 print:hidden"
    >
      <PencilLine aria-hidden="true" className="h-4 w-4" />
      {link.value.label}
    </a>
  );
}
