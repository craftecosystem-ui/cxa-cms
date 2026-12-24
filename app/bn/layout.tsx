import type { Metadata, Viewport } from "next";

import { rootMetadata, rootViewport } from "@/app/root-document";
import SiteLayout from "@/app/(site)/layout";

/**
 * The Bengali site: the same frame as the English one, in Bengali (docs/ARCHITECTURE.md §8). A root
 * layout of its own, so the server renders `<html lang="bn">`.
 */
export function generateMetadata(): Metadata {
  return rootMetadata();
}

export const viewport: Viewport = rootViewport;

export default function BengaliLayout({ children }: { children: React.ReactNode }) {
  return <SiteLayout locale="bn">{children}</SiteLayout>;
}
