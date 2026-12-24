import EnglishPage, * as english from "@/app/(site)/gallery/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

export default localizedPage("hi", "/gallery/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/gallery/[slug]", english);
