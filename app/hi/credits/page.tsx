import EnglishPage, * as english from "@/app/(site)/credits/page";
import { localizedMetadata, localizedPage } from "@/lib/i18n/route";

export const dynamic = "force-static";
export const revalidate = 300;

export default localizedPage("hi", "/credits", EnglishPage);
export const generateMetadata = localizedMetadata("hi", "/credits", english);
