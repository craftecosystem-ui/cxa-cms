import EnglishPage, * as english from "@/app/(site)/research/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("/research/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/research/[slug]", english);
