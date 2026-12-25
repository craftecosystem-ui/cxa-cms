import { FlaskConical } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * "The science of this craft", to the craft's page on KalaVigyan. The href comes from
 * lib/crafts/kala-vigyan.ts, which only gives one for a page that has its science written, so this never
 * points at an empty page. No hooks: the explorer list (a client island) and server pages share it.
 */
export function CraftScienceLink({ href, className }: { href: string; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group inline-flex min-h-8 flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded text-sm font-medium text-purple-700",
        className
      )}
    >
      <FlaskConical aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap underline decoration-purple-700/30 underline-offset-4 transition-colors group-hover:decoration-purple-700">
        The science of this craft
      </span>
      <span className="whitespace-nowrap font-normal text-ink-500">on KalaVigyan</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
