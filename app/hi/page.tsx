import EnglishPage, * as english from "@/app/(site)/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/", english);
