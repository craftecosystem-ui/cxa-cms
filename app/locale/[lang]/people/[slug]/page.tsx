import EnglishPage, * as english from "@/app/(site)/people/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("/people/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/people/[slug]", english);
