import EnglishPage, * as english from "@/app/(site)/events/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default localizedPage("hi", "/events/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/events/[slug]", english);
