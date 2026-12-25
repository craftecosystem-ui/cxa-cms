import "@/components/site/ds/design-system.css";

import Image from "next/image";

import type { Voice } from "@/lib/i18n/voice";

type Tone = "is-gold" | "is-earth" | "is-plum";

const FAMILY_TONE: Readonly<Record<string, Tone>> = {
  textile: "is-gold",
  "natural-fibre": "is-gold",
  paper: "is-gold",
  miscellaneous: "is-gold",
  wood: "is-earth",
  mud: "is-earth",
  leather: "is-earth",
  metal: "is-plum",
  stone: "is-plum"
};

const CREST_LIGHT = { src: "/logos/iit-kharagpur-white.png", width: 132, height: 148 };
const CREST_DARK = { src: "/logos/iit-kharagpur.svg", width: 132, height: 148 };

export function craftTone(family: string | null | undefined): Tone {
  return (family ? FAMILY_TONE[family] : undefined) ?? "is-gold";
}

export interface CraftTextCoverProps {
  name: string;
  voice?: Partial<Voice>;
  localName?: string | null;
  localNameLang?: string | null;
  eyebrow: string;
  eyebrowLang?: string;
  family?: string | null;
}

export function CraftTextCover({ name, voice, localName, localNameLang, eyebrow, eyebrowLang, family }: CraftTextCoverProps) {
  const tone = craftTone(family);
  const crest = tone === "is-gold" ? CREST_DARK : CREST_LIGHT;
  return (
    <div className={`ds-tcover is-hero ${tone}`} aria-hidden="true">
      <span className="ds-eyebrow is-plain" lang={eyebrowLang}>
        {eyebrow}
      </span>
      <span className="ds-stack ds-g12">
        <b {...voice}>{name}</b>
        {localName ? (
          <span className="ds-tc-local" lang={localNameLang ?? undefined}>
            {localName}
          </span>
        ) : null}
      </span>
      <Image className="ds-tc-logo" src={crest.src} width={crest.width} height={crest.height} alt="" unoptimized />
    </div>
  );
}
