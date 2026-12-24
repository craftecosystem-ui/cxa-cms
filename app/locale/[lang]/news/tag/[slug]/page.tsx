import EnglishPage, * as english from "@/app/(site)/news/tag/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export default localizedPage("/news/tag/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/news/tag/[slug]", english);
