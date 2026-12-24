import EnglishPage, * as english from "@/app/(site)/research/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/research", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/research", english);
