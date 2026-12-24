import EnglishPage, * as english from "@/app/(site)/publications/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/publications/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/publications/[slug]", english);
