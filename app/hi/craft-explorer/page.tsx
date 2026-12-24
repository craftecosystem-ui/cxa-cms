import EnglishPage, * as english from "@/app/(site)/craft-explorer/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/craft-explorer", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/craft-explorer", english);
