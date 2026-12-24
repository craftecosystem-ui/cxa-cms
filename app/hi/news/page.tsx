import EnglishPage, * as english from "@/app/(site)/news/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("hi", "/news", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/news", english);
