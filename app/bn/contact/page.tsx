import EnglishPage, * as english from "@/app/(site)/contact/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/contact", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/contact", english);
