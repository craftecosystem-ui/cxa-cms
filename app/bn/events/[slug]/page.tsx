import EnglishPage, * as english from "@/app/(site)/events/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default localizedPage("bn", "/events/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/events/[slug]", english);
