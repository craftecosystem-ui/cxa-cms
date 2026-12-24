import "@/components/site/ds/design-system.css";

import { cn } from "@/lib/utils";

export interface MandalaProps {
  size?: "page" | "cover";
  className?: string;
}

export function Mandala({ size = "page", className }: MandalaProps) {
  return <span aria-hidden="true" className={cn("ds-mandala", size === "cover" && "is-cover", className)} />;
}
