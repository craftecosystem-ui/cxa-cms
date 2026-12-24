import EnglishPage, * as english from "@/app/(site)/publications/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("bn", "/publications", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/publications", english);
