import "@/components/site/ds/design-system.css";

import type { ReactNode } from "react";

import { Frame, type FrameRatio } from "@/components/site/ds/Frame";
import { MediaImage } from "@/components/ui/MediaImage";
import { shows } from "@/lib/media/fallback";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";

export interface MediaFrameProps {
  media: MediaLike | null | undefined;
  picture?: Picture | null;
  ratio?: FrameRatio;
  radius?: 12 | 16 | 24;
  credit?: ReactNode;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

export function MediaFrame({ media, picture, ratio, radius, credit, alt, sizes, priority, className }: MediaFrameProps) {
  if (!shows(media, picture)) return null;
  return (
    <Frame ratio={ratio} radius={radius} credit={credit} className={className}>
      <div className="absolute inset-0">
        <MediaImage
          media={media}
          picture={picture}
          alt={alt}
          aspect="none"
          rounded="none"
          sizes={sizes}
          priority={priority}
          className="h-full w-full"
        />
      </div>
    </Frame>
  );
}
