import EnglishPage, * as english from "@/app/(site)/search/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("hi", "/search", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/search", english);
