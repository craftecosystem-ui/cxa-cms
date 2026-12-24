import { NotFoundBody } from "@/components/site/NotFoundBody";
import { messagesFor } from "@/lib/i18n/messages";

/** The Hindi 404, inside the Hindi frame, for the same reason as app/(site)/not-found.tsx. */
export default function HindiNotFound() {
  return <NotFoundBody locale="hi" strings={messagesFor("hi").errors.notFound} />;
}
