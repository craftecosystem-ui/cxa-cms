import EnglishPage, * as english from "@/app/(site)/news/category/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export default localizedPage("bn", "/news/category/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/news/category/[slug]", english);
