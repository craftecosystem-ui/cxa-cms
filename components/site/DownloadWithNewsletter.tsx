"use client";

/**
 * A file download that offers the newsletter once the reader has taken the file.
 *
 * The link stays a plain `<a>` to the files route, exactly as before: the browser downloads, the route
 * counts it, nothing is intercepted or delayed. Clicking it only reveals the short sign-up underneath,
 * on its own line in the same row of actions. It does not take focus, so a keyboard reader who pressed
 * the link stays on it.
 */

import { useState, type ReactNode } from "react";

import { NewsletterSignup } from "@/components/site/NewsletterSignup";

interface DownloadWithNewsletterProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export function DownloadWithNewsletter({ href, className, children }: DownloadWithNewsletterProps) {
  const [taken, setTaken] = useState(false);

  return (
    <>
      <a href={href} className={className} onClick={() => setTaken(true)}>
        {children}
      </a>
      {taken ? (
        <div className="w-full max-w-xl basis-full">
          <NewsletterSignup
            variant="inline"
            source="other"
            blurb="When the Centre publishes again, its newsletter says so. A few times a year, nothing else."
          />
        </div>
      ) : null}
    </>
  );
}
