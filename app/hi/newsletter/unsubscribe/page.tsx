import EnglishPage, * as english from "@/app/(site)/newsletter/unsubscribe/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("hi", "/newsletter/unsubscribe", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/newsletter/unsubscribe", english);
