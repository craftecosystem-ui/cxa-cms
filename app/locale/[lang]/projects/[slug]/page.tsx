import EnglishPage, * as english from "@/app/(site)/projects/[slug]/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("/projects/[slug]", EnglishPage);
export const generateMetadata = localizedMetadata("/projects/[slug]", english);
