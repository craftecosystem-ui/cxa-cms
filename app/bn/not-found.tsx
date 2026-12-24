import { NotFoundBody } from "@/components/site/NotFoundBody";
import { messagesFor } from "@/lib/i18n/messages";

/** The Bengali 404, inside the Bengali frame, for the same reason as app/(site)/not-found.tsx. */
export default function BengaliNotFound() {
  return <NotFoundBody locale="bn" strings={messagesFor("bn").errors.notFound} />;
}
