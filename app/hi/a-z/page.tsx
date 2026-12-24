import EnglishPage, * as english from "@/app/(site)/a-z/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/a-z", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/a-z", english);
