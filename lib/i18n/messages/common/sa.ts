import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const sa: Translation<typeof en> = {
  home: "मुख्यपृष्ठम्",
  opensInNewTab: "(नूतने पटले उद्घाट्यते)",
  skipToContent: "मुख्यविषयं प्रति गच्छतु",
  languagePicker: {
    title: "भाषा",
    find: "भाषाम् अन्विष्यतु",
    hint: "भाषायाः नाम आङ्ग्लभाषायां तस्याः स्वकीयलिप्यां वा टङ्कयतु।",
    found: "{total} मध्ये {count} भाषाः",
    count: { one: "भाषा-सङ्ख्या: {count}", other: "भाषा-सङ्ख्या: {count}" },
    noMatches: "किमपि अनुरूपं नास्ति",
    noLanguageMatches: "“{query}” इत्यनेन अनुरूपा काऽपि भाषा नास्ति।",
    showAll: "सर्वाः दर्शयतु ({count})",
    list: "भाषा-सूची",
    untranslated: "अद्यापि अननूदितानि पृष्ठानि आङ्ग्लभाषायाम् एव तिष्ठन्ति।"
  },
  inEnglish: {
    some: "अस्य पृष्ठस्य कश्चन पाठः आङ्ग्लभाषायाम् अस्ति।",
    all: "अस्य पृष्ठस्य पाठः आङ्ग्लभाषायाम् अस्ति।"
  }
};
