import SiteLayout from "@/app/(site)/layout";

/**
 * The Bengali site: the same frame as the English one, in Bengali (docs/ARCHITECTURE.md §8).
 */
export default function BengaliLayout({ children }: { children: React.ReactNode }) {
  return <SiteLayout locale="bn">{children}</SiteLayout>;
}
