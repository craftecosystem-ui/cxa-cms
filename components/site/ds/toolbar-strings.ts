import type { ToolbarStrings } from "@/components/site/ds/ListToolbar";
import type { Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";

export function listToolbarStrings(locale: Locale): ToolbarStrings {
  const messages = getMessages();
  const toolbar = messages.shared.toolbar;
  const at = (text: string, key: MessageKey) => ({ text, lang: englishFallback(locale, key) });
  return {
    all: at(messages.search.all, "search.all"),
    filters: at(toolbar.filters, "shared.toolbar.filters"),
    clearAll: at(messages.people.directory.clearAll, "people.directory.clearAll"),
    remove: at(messages.publications.filters.remove, "publications.filters.remove"),
    close: at(messages.shared.lightbox.close, "shared.lightbox.close"),
    time: at(toolbar.time, "shared.toolbar.time"),
    anyTime: at(toolbar.anyTime, "shared.toolbar.anyTime"),
    from: at(toolbar.from, "shared.toolbar.from"),
    to: at(toolbar.to, "shared.toolbar.to"),
    apply: at(toolbar.apply, "shared.toolbar.apply"),
    earliest: at(messages.craftExplorer.timeline.earliest, "craftExplorer.timeline.earliest"),
    latest: at(messages.craftExplorer.timeline.latest, "craftExplorer.timeline.latest"),
    range: at(messages.craftExplorer.toolbar.period, "craftExplorer.toolbar.period"),
    since: at(messages.shared.personCard.since, "shared.personCard.since"),
    until: at(messages.shared.personCard.until, "shared.personCard.until")
  };
}
