import "@/components/site/ds/design-system.css";

import Link from "next/link";
import { MapPin } from "lucide-react";

import { MediaImage } from "@/components/ui/MediaImage";
import type { Voice } from "@/lib/i18n/voice";
import type { Picture } from "@/lib/media/screens";
import type { MediaLike } from "@/lib/media/url";

export interface CraftRowLabel {
  name: string;
  lang?: string;
}

export interface CraftRowProps {
  href: string;
  name: string;
  voice?: Partial<Voice>;
  initial: string;
  cover?: MediaLike | null;
  picture?: Picture | null;
  place?: CraftRowLabel | null;
  family?: CraftRowLabel | null;
  priority?: boolean;
}

export function CraftRow({ href, name, voice, initial, cover, picture, place, family, priority = false }: CraftRowProps) {
  return (
    <Link className="ds-crow" href={href}>
      {cover ? (
        <span className="ds-media" aria-hidden="true">
          <span className="absolute inset-0">
            <MediaImage
              media={cover}
              picture={picture ?? null}
              alt=""
              aspect="none"
              rounded="none"
              sizes="72px"
              priority={priority}
              className="h-full w-full"
            />
          </span>
        </span>
      ) : (
        <span className="ds-ini" aria-hidden="true">
          {initial}
        </span>
      )}
      <span className="ds-stack ds-g8">
        <span className="ds-nm" {...voice}>
          {name}
        </span>
        {place ? (
          <span className="ds-meta ds-row ds-g8">
            <MapPin aria-hidden="true" className="ds-ic is-sm" />
            <span lang={place.lang}>{place.name}</span>
          </span>
        ) : null}
      </span>
      {family ? (
        <span className="ds-badge is-line" lang={family.lang}>
          {family.name}
        </span>
      ) : null}
    </Link>
  );
}
