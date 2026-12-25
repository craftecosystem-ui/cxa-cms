import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/search/en";

export const ml: Translation<typeof en> = {
  metaTitle: "തിരയൽ",
  metaTitleQuery: "തിരയൽ: {query}",
  metaDescription:
    "കേന്ദ്രത്തിന്റെ ഗവേഷണം, പ്രസിദ്ധീകരണങ്ങൾ, വാർത്തകൾ, പരിപാടികൾ, വ്യക്തികൾ, കരകൗശല ശേഖരം എന്നിവയിൽ തിരയുക.",
  metaDescriptionQuery: "വെബ്സൈറ്റിൽ “{query}” എന്നതുമായി പൊരുത്തപ്പെടുന്നതെല്ലാം.",
  crumb: "തിരയൽ",
  eyebrow: "തിരയൽ",
  title: "വെബ്സൈറ്റിൽ തിരയുക",
  deck: "കരകൗശലങ്ങൾ, വ്യക്തികൾ, പ്രസിദ്ധീകരണങ്ങൾ, പരിപാടികൾ, പേജുകൾ.",
  label: "വെബ്സൈറ്റിൽ തിരയുക",
  placeholder: "ഒരു കരകൗശലം, ഒരു വ്യക്തി, ഒരു പ്രസിദ്ധീകരണം, ഒരു സ്ഥലം…",
  submit: "തിരയുക",
  filterLabel: "ഫലത്തിന്റെ തരം",
  all: "എല്ലാം",
  facets: {
    page: "പേജുകൾ",
    person: "വ്യക്തികൾ",
    researchArea: "ഗവേഷണം",
    project: "പദ്ധതികൾ",
    publication: "പ്രസിദ്ധീകരണങ്ങൾ",
    post: "വാർത്തകൾ",
    event: "പരിപാടികൾ",
    craft: "കരകൗശലങ്ങൾ",
    album: "ആൽബങ്ങൾ",
    file: "ഫയലുകൾ",
    content: "മറ്റ് ഉള്ളടക്കങ്ങൾ"
  },
  types: {
    page: "പേജ്",
    person: "വ്യക്തി",
    researchArea: "ഗവേഷണ മേഖല",
    project: "പദ്ധതി",
    publication: "പ്രസിദ്ധീകരണം",
    post: "വാർത്ത",
    event: "പരിപാടി",
    craft: "കരകൗശലം",
    album: "ആൽബം",
    file: "ഫയൽ",
    content: "ഉള്ളടക്കം"
  },
  results: { one: "“{query}” എന്നതിന് {count} ഫലം", other: "“{query}” എന്നതിന് {count} ഫലങ്ങൾ" },
  resultsHeading: "ഫലങ്ങൾ",
  showingAll: { one: "ഒരേയൊരു ഫലം കാണിക്കുന്നു.", other: "{count} ഫലങ്ങൾ എല്ലാം കാണിക്കുന്നു." },
  showingFirst: "ആകെ {count}; ആദ്യത്തെ {shown} എണ്ണം കാണിക്കുന്നു. പട്ടിക ചുരുക്കാൻ ഒരു വാക്കുകൂടി ചേർക്കുക.",
  notWhat: "നിങ്ങൾക്കു വേണ്ടത് ഇതിലില്ലേ?",
  browseAz: "A–Z സൂചിക കാണുക",
  photographs: { one: "{count} ഫോട്ടോ", other: "{count} ഫോട്ടോകൾ" },
  noneTitle: "“{query}” എന്നതുമായി പൊരുത്തപ്പെടുന്നതൊന്നുമില്ല",
  noneText: "മറ്റൊരു വാക്ക് ഉപയോഗിച്ച് തിരഞ്ഞുനോക്കുക, അല്ലെങ്കിൽ A–Z സൂചിക കാണുക.",
  noneTyped: "ഈ തരത്തിൽ “{query}” എന്നതുമായി പൊരുത്തപ്പെടുന്നതൊന്നുമില്ല.",
  allTypes: "എല്ലാ തരങ്ങളിലും തിരയുക",
  latestNews: "ഏറ്റവും പുതിയ വാർത്തകൾ",
  featuredProjects: "എടുത്തുകാണിക്കുന്ന പദ്ധതികൾ"
};
