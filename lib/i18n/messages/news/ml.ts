import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const ml: Translation<typeof en> = {
  metaTitle: "വാർത്തകൾ",
  metaTitlePage: "വാർത്തകൾ, പേജ് {page}",
  metaDescription:
    "കേന്ദ്രത്തിൽനിന്നുള്ള ഗവേഷണ കണ്ടെത്തലുകൾ, നിയമനങ്ങൾ, ഫീൽഡ് പഠന കുറിപ്പുകൾ, അറിയിപ്പുകൾ — ഏറ്റവും പുതിയവ ആദ്യം.",
  feedTitleRss: "വാർത്തകൾ (RSS)",
  feedTitleAtom: "വാർത്തകൾ (Atom)",
  crumb: "വാർത്തകൾ",
  eyebrow: "വാർത്തകൾ",
  title: "വാർത്തകൾ",
  deck: "കേന്ദ്രത്തിൽനിന്ന്, ഏറ്റവും പുതിയവ ആദ്യം.",
  category: {
    eyebrow: "വാർത്തകൾ",
    deck: "{name} വിഭാഗത്തിലെ ലേഖനങ്ങൾ, ഏറ്റവും പുതിയവ ആദ്യം.",
    metaTitle: "{name}, വാർത്തകൾ",
    notFound: "വിഭാഗം കണ്ടെത്തിയില്ല"
  },
  tag: {
    eyebrow: "വാർത്താ വിഷയം",
    deck: "{name} എന്ന വിഷയത്തിലുള്ള ലേഖനങ്ങൾ, ഏറ്റവും പുതിയവ ആദ്യം.",
    metaTitle: "{name}, വാർത്തകൾ",
    notFound: "വിഷയം കണ്ടെത്തിയില്ല",
    events: { one: "ഈ വിഷയത്തിലുള്ള {count} പരിപാടി", other: "ഈ വിഷയത്തിലുള്ള {count} പരിപാടികൾ" }
  },
  filters: {
    label: "വാർത്തകൾ ഫിൽട്ടർ ചെയ്യുക",
    category: "വിഭാഗം",
    all: "എല്ലാം",
    remove: "ഈ ഫിൽട്ടർ നീക്കുക"
  },
  readStory: "വാർത്ത വായിക്കുക",
  minutes: { one: "{count} മിനിറ്റ് വായന", other: "{count} മിനിറ്റ് വായന" },
  showing: {
    one: "ആകെ {count} ലേഖനത്തിൽ {shown} എണ്ണം കാണിക്കുന്നു",
    other: "ആകെ {count} ലേഖനങ്ങളിൽ {shown} എണ്ണം കാണിക്കുന്നു"
  },
  listHeading: "ലേഖനങ്ങൾ",
  allNews: "എല്ലാ വാർത്തകളും",
  emptyTitle: "ആദ്യ വാർത്ത ഉടൻ വരുന്നു",
  emptyText: "അത് പ്രസിദ്ധീകരിക്കുമ്പോൾ അറിയാൻ താഴെയുള്ള ഒരു ഫീഡ് പിന്തുടരുക.",
  scopeEmptyTitle: "ഇവിടെ ഇതുവരെ ഒന്നുമില്ല",
  scopeEmptyText: "ഇതിനു കീഴിൽ ഒരു ലേഖനം ചേർത്താലുടൻ അത് ഇവിടെ കാണാം.",
  pastEndTitle: "പേജ് {page} ഇല്ല",
  firstPage: "ആദ്യ പേജിലേക്ക് മടങ്ങുക",
  article: {
    notFound: "ലേഖനം കണ്ടെത്തിയില്ല",
    updated: "പുതുക്കിയത്: {date}",
    contents: "ഈ ലേഖനത്തിൽ",
    listen: "ഈ ലേഖനം കേൾക്കുക",
    readNext: "അടുത്തതായി വായിക്കുക",
    moreIn: "{name} വിഭാഗത്തിൽ കൂടുതൽ",
    allIn: "{name} വിഭാഗത്തിലെ എല്ലാ ലേഖനങ്ങളും",
    newsletterTitle: "അടുത്ത വാർത്ത, നിങ്ങളുടെ ഇൻബോക്സിൽ.",
    newsletterNote: "തീയതികളും റിപ്പോർട്ടുകളും, വർഷത്തിൽ ഏതാനും കത്തുകൾ."
  },
  feedsEyebrow: "വാർത്തകൾ പിന്തുടരുക",
  feedsTitle: "ഏതു ഫീഡ് റീഡറും മതി. അക്കൗണ്ട് വേണ്ട.",
  rss: "RSS ഫീഡ്",
  atom: "Atom ഫീഡ്"
};
