import EnglishPage, * as english from "@/app/(site)/research/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/research/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/research/[slug]", english);
