import EnglishPage, * as english from "@/app/(site)/gallery/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export default localizedPage("bn", "/gallery", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/gallery", english);
