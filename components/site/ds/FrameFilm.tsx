"use client";

import "@/components/site/ds/design-system.css";

import { useEffect, useRef, type ReactNode } from "react";

import { useReducedMotionPreference } from "@/components/motion/useReducedMotionPreference";
import { Frame, type FrameRatio } from "@/components/site/ds/Frame";
import { MediaImage } from "@/components/ui/MediaImage";
import type { MediaLike } from "@/lib/media/url";

export interface FrameFilmProps {
  media: MediaLike;
  src: string | null;
  still: boolean;
  ratio?: FrameRatio;
  credit?: ReactNode;
  sizes: string;
}

export function FrameFilm({ media, src, still, ratio = "a43", credit, sizes }: FrameFilmProps) {
  const reduce = useReducedMotionPreference();
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const film = ref.current;
    if (!film) return;
    film.muted = true;
    void film.play().catch(() => undefined);
  }, [reduce, src]);

  return (
    <Frame ratio={ratio} credit={credit}>
      {still ? (
        <div className="absolute inset-0">
          <MediaImage media={media} alt="" aspect="none" rounded="none" priority sizes={sizes} className="h-full w-full" />
        </div>
      ) : null}
      {reduce || !src ? null : (
        <video
          ref={ref}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </Frame>
  );
}
