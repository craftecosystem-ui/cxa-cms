"use client";

import { useEffect, useRef } from "react";

const PHONE = "(max-width: 700px)";
const MIN_ON_SCREEN = 12;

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
  const room = Number(text.dataset.room);
  const spaced = Array.from(text.querySelectorAll<SVGTSpanElement>(".ra-sp"));
  const count = spaced.reduce((sum, span) => sum + Array.from(span.textContent ?? "").length, 0);
  if (!room || count === 0) return;
  const spacing = Math.max(0, (room - natural(text)) / count);
  for (const span of spaced) span.style.letterSpacing = `${spacing.toFixed(2)}px`;
}

function fitArc(text: SVGTextElement, scale: number) {
  const room = Number(text.dataset.room);
  const size = Number(text.dataset.size);
  if (!size) return;
  text.style.fontSize = `${size}px`;
  const length = natural(text);
  if (!room || length <= room) return;
  const floor = MIN_ON_SCREEN / Math.max(scale, 0.01);
  text.style.fontSize = `${Math.max(floor, (size * room) / length).toFixed(2)}px`;
}

export function RingFit() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = marker.current?.parentElement;
    const svg = host?.querySelector("svg");
    if (!host || !svg) return;
    const viewWidth = svg.viewBox.baseVal.width || 600;
    const fit = () => {
      const scale = svg.getBoundingClientRect().width / viewWidth;
      for (const text of Array.from(svg.querySelectorAll<SVGTextElement>("text[data-fit]"))) {
        if (getComputedStyle(text).display === "none") continue;
        if (text.dataset.fit === "ring") fitRing(text);
        else fitArc(text, scale);
      }
    };
    let live = true;
    const run = () => {
      if (live) fit();
    };
    void document.fonts.ready.then(run);
    document.fonts.addEventListener("loadingdone", run);
    const phone = window.matchMedia(PHONE);
    phone.addEventListener("change", run);
    return () => {
      live = false;
      document.fonts.removeEventListener("loadingdone", run);
      phone.removeEventListener("change", run);
    };
  }, []);

  return <span ref={marker} hidden />;
}
