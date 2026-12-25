import { NotFoundStage } from "@/components/site/ds/NotFoundStage";
import { englishFallback, messagesFor } from "@/lib/i18n/messages";
import { getFrameLocale } from "@/lib/i18n/request";

export default function LanguageNotFound() {
  const locale = getFrameLocale();
  return (
    <NotFoundStage
      locale={locale}
      strings={messagesFor(locale).errors.notFound}
      pageLang={englishFallback(locale, "errors.notFound.page.title")}
    />
  );
}
