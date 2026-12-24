import EnglishPage, * as english from "@/app/(site)/accessibility/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/accessibility", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/accessibility", english);
