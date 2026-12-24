import EnglishPage, * as english from "@/app/(site)/[...slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export default localizedPage("bn", "/[...slug]", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/[...slug]", english);
