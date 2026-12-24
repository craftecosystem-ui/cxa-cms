import "server-only";

import { CENTRE_NAME } from "@/lib/newsletter/email-kit";
import { getSettingCached } from "@/lib/settings/service";

export async function siteName(): Promise<string> {
  const branding = await getSettingCached("branding");
  return branding.siteName.trim() || CENTRE_NAME;
}
