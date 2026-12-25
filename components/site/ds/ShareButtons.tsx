"use client";

import "@/components/site/ds/design-system.css";

import { Copy, Mail, Share2 } from "lucide-react";

import { Linkedin, Twitter } from "@/components/icons/brands";
import { useToast } from "@/components/ui/ToastProvider";
import { useHydrated } from "@/lib/client/useHydrated";

export interface ShareStrings {
  heading: string;
  on: string;
  email: string;
  copy: string;
  copied: string;
  copyFailed: string;
  copyFailedText: string;
  native: string;
  lang?: "en";
}

export interface ShareButtonsProps {
  url: string;
  title: string;
  text?: string;
  strings: ShareStrings;
  headingId: string;
}

function named(template: string, name: string): string {
  return template.replace("{name}", name);
}

export function ShareButtons({ url, title, text, strings, headingId }: ShareButtonsProps) {
  const { toast } = useToast();
  const hydrated = useHydrated();
  const canShare = hydrated && typeof navigator.share === "function";
  const canCopy = hydrated && typeof navigator.clipboard?.writeText === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ tone: "success", title: strings.copied, description: url });
    } catch {
      toast({ tone: "error", title: strings.copyFailed, description: strings.copyFailedText.replace("{url}", url) });
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copy();
    }
  };

  const mail = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text ? `${text}\n\n${url}` : url)}`;

  return (
    <div className="ds-stack ds-g12">
      <p id={headingId} className="ds-eyebrow is-plain" lang={strings.lang}>
        {strings.heading}
      </p>
      <div className="ds-share" role="group" aria-labelledby={headingId}>
        <a
          className="ds-icon-btn is-line"
          href={url}
          onClick={
            canCopy
              ? (event) => {
                  event.preventDefault();
                  void copy();
                }
              : undefined
          }
          aria-label={strings.copy}
          lang={strings.lang}
        >
          <Copy aria-hidden="true" className="ds-ic is-sm" />
        </a>
        <a
          className="ds-icon-btn is-line"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={named(strings.on, "LinkedIn")}
          lang={strings.lang}
        >
          <Linkedin aria-hidden="true" className="ds-ic is-sm" />
        </a>
        <a
          className="ds-icon-btn is-line"
          href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={named(strings.on, "X")}
          lang={strings.lang}
        >
          <Twitter aria-hidden="true" className="ds-ic is-sm" />
        </a>
        <a className="ds-icon-btn is-line" href={mail} aria-label={strings.email} lang={strings.lang}>
          <Mail aria-hidden="true" className="ds-ic is-sm" />
        </a>
        {canShare ? (
          <button className="ds-icon-btn is-line" type="button" onClick={share} aria-label={strings.native} lang={strings.lang}>
            <Share2 aria-hidden="true" className="ds-ic is-sm" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
