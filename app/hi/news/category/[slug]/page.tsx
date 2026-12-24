import EnglishPage, * as english from "@/app/(site)/news/category/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export default localizedPage("hi", "/news/category/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/news/category/[slug]", english);
