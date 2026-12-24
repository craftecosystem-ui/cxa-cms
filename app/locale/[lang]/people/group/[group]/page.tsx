import EnglishPage, * as english from "@/app/(site)/people/group/[group]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export default localizedPage("/people/group/[group]", EnglishPage);
export const generateMetadata = localizedMetadata("/people/group/[group]", english);
