import EnglishPage, * as english from "@/app/(site)/people/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/people", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/people", english);
