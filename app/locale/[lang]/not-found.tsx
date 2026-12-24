import { NotFoundBody } from "@/components/site/NotFoundBody";
import { messagesFor } from "@/lib/i18n/messages";
import { getFrameLocale } from "@/lib/i18n/request";

/**
 * The 404 of every language page, inside its frame, for the same reason as app/(site)/not-found.tsx.
 * It receives no params, so it reads the address's language set by the layout and the page
 * (lib/i18n/request.ts): a missing record under `/bn` is a Bengali 404 even where the route's content
 * would have been English.
 */
export default function LanguageNotFound() {
  const locale = getFrameLocale();
  return <NotFoundBody locale={locale} strings={messagesFor(locale).errors.notFound} />;
}
