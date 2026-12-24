import EnglishPage, * as english from "@/app/(site)/gallery/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-dynamic";

export default localizedPage("/gallery", EnglishPage);
export const generateMetadata = localizedMetadata("/gallery", english);
