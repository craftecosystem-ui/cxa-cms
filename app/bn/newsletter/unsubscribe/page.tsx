import EnglishPage, * as english from "@/app/(site)/newsletter/unsubscribe/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("bn", "/newsletter/unsubscribe", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/newsletter/unsubscribe", english);
