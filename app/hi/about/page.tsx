import EnglishPage, * as english from "@/app/(site)/about/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/about", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/about", english);
