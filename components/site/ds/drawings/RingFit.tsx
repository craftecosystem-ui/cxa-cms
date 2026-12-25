"use client";

import { useEffect, useRef } from "react";

function natural(text: SVGTextElement): number {
  const clone = text.cloneNode(true) as SVGTextElement;
  const path = clone.querySelector("textPath");
  if (path) path.replaceWith(...Array.from(path.childNodes));
  for (const spaced of Array.from(clone.querySelectorAll<SVGTSpanElement>(".ra-sp"))) spaced.style.letterSpacing = "0px";
  clone.removeAttribute("data-fit");
  clone.style.visibility = "hidden";
  text.ownerSVGElement?.appendChild(clone);
  const length = clone.getComputedTextLength();
  clone.remove();
  return length;
}

function fitRing(text: SVGTextElement) {
  const count = Number(text.dataset.count);
  const size = parseFloat(getComputedStyle(text).fontSize);
  if (!count || !size) return;
  const length = natural(text);
  if (length > 0) text.style.setProperty("--ra-b", (length / (size * count)).toFixed(5));
}

export function RingFit() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const svg = marker.current?.parentElement?.querySelector("svg");
    if (!svg) return;
    let live = true;
    const run = () => {
      if (!live) return;
      for (const text of Array.from(svg.querySelectorAll<SVGTextElement>("text[data-fit='ring']"))) fitRing(text);
    };
    void document.fonts.ready.then(run);
    document.fonts.addEventListener("loadingdone", run);
    return () => {
      live = false;
      document.fonts.removeEventListener("loadingdone", run);
    };
  }, []);

  return <span ref={marker} hidden />;
}
