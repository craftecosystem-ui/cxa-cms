import EnglishPage, * as english from "@/app/(site)/events/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export default localizedPage("/events", EnglishPage);
export const generateMetadata = localizedMetadata("/events", english);
