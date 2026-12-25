import EnglishPage, * as english from "@/app/(site)/news/category/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export default localizedPage("/news/category/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/news/category/[slug]", english);
