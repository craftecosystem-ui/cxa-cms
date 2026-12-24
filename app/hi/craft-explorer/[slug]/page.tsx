import EnglishPage, * as english from "@/app/(site)/craft-explorer/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/craft-explorer/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/craft-explorer/[slug]", english);
