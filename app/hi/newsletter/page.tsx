import EnglishPage, * as english from "@/app/(site)/newsletter/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("hi", "/newsletter", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/newsletter", english);
