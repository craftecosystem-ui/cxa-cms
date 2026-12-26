"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const TARGETS = ":is(.ds-night, .ds-nl, .ds-ftr-band) .ds-btn.is-pri, .ds-ftr-band > .ds-thread";
const SEATED = 0.6;

export function GoldSheen() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= SEATED) entry.target.setAttribute("data-sheen", "");
          else if (!entry.isIntersecting) entry.target.removeAttribute("data-sheen");
        }
      },
      { threshold: [0, SEATED] }
    );
    for (const target of document.querySelectorAll(TARGETS)) observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
