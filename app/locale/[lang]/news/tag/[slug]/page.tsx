import EnglishPage, * as english from "@/app/(site)/news/tag/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export default localizedPage("/news/tag/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/news/tag/[slug]", english);
