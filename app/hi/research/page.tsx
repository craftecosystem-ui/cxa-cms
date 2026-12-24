import EnglishPage, * as english from "@/app/(site)/research/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/research", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/research", english);
