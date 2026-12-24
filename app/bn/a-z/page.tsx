import EnglishPage, * as english from "@/app/(site)/a-z/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/a-z", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/a-z", english);
