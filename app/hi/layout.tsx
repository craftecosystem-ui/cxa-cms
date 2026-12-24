import SiteLayout from "@/app/(site)/layout";

/**
 * The Hindi site: the same frame as the English one, in Hindi (docs/ARCHITECTURE.md §8).
 */
export default function HindiLayout({ children }: { children: React.ReactNode }) {
  return <SiteLayout locale="hi">{children}</SiteLayout>;
}
