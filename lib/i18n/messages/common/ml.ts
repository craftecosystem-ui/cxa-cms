import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const ml: Translation<typeof en> = {
  home: "ഹോം",
  opensInNewTab: "(പുതിയ ടാബിൽ തുറക്കുന്നു)",
  skipToContent: "പ്രധാന ഉള്ളടക്കത്തിലേക്ക് പോകുക",
  languagePicker: {
    title: "ഭാഷ",
    find: "ഭാഷ തിരയുക",
    hint: "ഭാഷയുടെ പേര് ഇംഗ്ലീഷിലോ ആ ഭാഷയുടെ സ്വന്തം ലിപിയിലോ ടൈപ്പ് ചെയ്യുക.",
    found: "{total} ഭാഷകളിൽ {count} എണ്ണം",
    count: { one: "{count} ഭാഷ", other: "{count} ഭാഷകൾ" },
    noMatches: "പൊരുത്തങ്ങളൊന്നുമില്ല",
    noLanguageMatches: "“{query}” എന്നതുമായി പൊരുത്തപ്പെടുന്ന ഭാഷയൊന്നുമില്ല.",
    showAll: "എല്ലാ {count} ഭാഷകളും കാണിക്കുക",
    list: "ഭാഷകൾ",
    untranslated: "ഇതുവരെ വിവർത്തനം ചെയ്യാത്ത പേജുകൾ ഇംഗ്ലീഷിൽത്തന്നെ തുടരും."
  },
  inEnglish: {
    some: "ഈ പേജിലെ ചില ഭാഗങ്ങൾ ഇംഗ്ലീഷിലാണ്.",
    all: "ഈ പേജിലെ ഉള്ളടക്കം ഇംഗ്ലീഷിലാണ്."
  }
};
