import EnglishPage, * as english from "@/app/(site)/contact/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/contact", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/contact", english);
