import EnglishPage, * as english from "@/app/(site)/newsletter/confirm/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("hi", "/newsletter/confirm", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/newsletter/confirm", english);
