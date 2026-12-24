import EnglishPage, * as english from "@/app/(site)/projects/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export default localizedPage("/projects", EnglishPage);
export const generateMetadata = localizedMetadata("/projects", english);
