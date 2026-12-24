import EnglishPage, * as english from "@/app/(site)/events/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const revalidate = 300;

export default localizedPage("bn", "/events", EnglishPage);
export const generateMetadata = localizedMetadata("bn", "/events", english);
