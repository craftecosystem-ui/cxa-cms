import EnglishPage, * as english from "@/app/(site)/craft-explorer/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export default localizedPage("/craft-explorer", EnglishPage);
export const generateMetadata = localizedMetadata("/craft-explorer", english);
