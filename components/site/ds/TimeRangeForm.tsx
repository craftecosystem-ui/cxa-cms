"use client";

import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

export interface TimeRangeFormProps {
  action: string;
  className?: string;
  children: ReactNode;
}

function bound(data: FormData, name: string): string | null {
  const year = String(data.get(name) ?? "").trim();
  if (!/^\d{4}$/.test(year)) return null;
  const month = String(data.get(`${name}Month`) ?? "").trim();
  return /^\d{2}$/.test(month) ? `${year}-${month}` : year;
}

export function TimeRangeForm({ action, className, children }: TimeRangeFormProps) {
  const router = useRouter();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      if (typeof value !== "string" || value === "") continue;
      if (key === "from" || key === "to" || key === "fromMonth" || key === "toMonth") continue;
      next.append(key, value);
    }
    const from = bound(data, "from");
    const to = bound(data, "to");
    if (from) next.set("from", from);
    if (to) next.set("to", to);
    const query = next.toString();
    router.push(query ? `${action}?${query}` : action, { scroll: false });
  };

  return (
    <form className={className} action={action} method="get" onSubmit={onSubmit}>
      {children}
    </form>
  );
}
