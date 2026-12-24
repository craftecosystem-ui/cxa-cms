import EnglishPage, * as english from "@/app/(site)/news/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default localizedPage("/news/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/news/[slug]", english);
