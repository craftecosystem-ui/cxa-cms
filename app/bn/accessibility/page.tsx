import EnglishPage, * as english from "@/app/(site)/accessibility/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/accessibility", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/accessibility", english);
