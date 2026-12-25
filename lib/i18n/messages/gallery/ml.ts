import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/gallery/en";

export const ml: Translation<typeof en> = {
  metaTitle: "ഗാലറി",
  metaTitlePage: "ഗാലറി, പേജ് {page}",
  metaTitleType: "{name}, ഗാലറി",
  metaDescription:
    "കേന്ദ്രത്തിന്റെ ശിൽപശാലകളിൽനിന്നും ഫീൽഡ് പഠനത്തിൽനിന്നുമുള്ള ഫോട്ടോകളും ഫിലിമുകളും, ആൽബങ്ങളായി ക്രമീകരിച്ചവ.",
  crumb: "ഗാലറി",
  eyebrow: "മാധ്യമ കേന്ദ്രം",
  title: "ഗാലറി",
  deck: "കേന്ദ്രത്തിന്റെ ശിൽപശാലകളിൽനിന്നും ഫീൽഡ് പഠനത്തിൽനിന്നുമുള്ള ഫോട്ടോകളും ഫിലിമുകളും.",
  heroCaption: "{title}, {month}",
  filters: {
    label: "ആൽബങ്ങൾ ഫിൽട്ടർ ചെയ്യുക",
    type: "ആൽബത്തിന്റെ തരം",
    all: "എല്ലാ ആൽബങ്ങളും",
    year: "വർഷം",
    allYears: "എല്ലാ വർഷങ്ങളും"
  },
  listHeading: "ആൽബങ്ങൾ",
  showingAll: { one: "ഒരേയൊരു ആൽബം കാണിക്കുന്നു", other: "{count} ആൽബങ്ങൾ എല്ലാം കാണിക്കുന്നു" },
  showingRange: "ആകെ {count} ആൽബങ്ങൾ — അവയിൽ {first}–{last} കാണിക്കുന്നു",
  photographs: { one: "{count} ഫോട്ടോ", other: "{count} ഫോട്ടോകൾ" },
  films: { one: "{count} ഫിലിം", other: "{count} ഫിലിമുകൾ" },
  video: "വീഡിയോ",
  emptyTitle: "ആദ്യ ആൽബം ഉടൻ വരുന്നു",
  emptyText: "ആൽബങ്ങൾ പ്രസിദ്ധീകരിക്കുന്ന മുറയ്ക്ക് ഇവിടെ കാണാം.",
  noMatchTitle: "ഇവിടെ ഇതുവരെ ആൽബങ്ങളൊന്നുമില്ല",
  noMatchText: "മറ്റൊരു തരമോ വർഷമോ തിരഞ്ഞെടുത്തുനോക്കുക.",
  clear: "എല്ലാ ആൽബങ്ങളും",
  pastEndTitle: "പേജ് {page} ഇല്ല",
  firstPage: "ആദ്യ പേജിലേക്ക് മടങ്ങുക",
  creditsLine: "ഈ വെബ്സൈറ്റിലെ ഓരോ ഫോട്ടോയ്ക്കും കടപ്പാട് രേഖപ്പെടുത്തിയിട്ടുണ്ട്.",
  creditsAction: "ഫോട്ടോ കടപ്പാട്",
  album: {
    notFound: "ആൽബം കണ്ടെത്തിയില്ല",
    eyebrow: "ആൽബം",
    photographsOf: "{title} ആൽബത്തിലെ ഫോട്ടോകൾ",
    films: "ഫിലിം",
    filmOne: "{title} ആൽബത്തിലെ ഫിലിം",
    filmOf: "{title} ആൽബത്തിലെ ഫിലിം {n}, ആകെ {count}",
    openImage: "ഫോട്ടോ {n}, ആകെ {count} — തുറക്കുക",
    openImageDescribed: "ഫോട്ടോ {n}, ആകെ {count} — തുറക്കുക: {text}",
    stillAlt: "{title} ആൽബത്തിലെ {kind} ദൃശ്യത്തിൽനിന്നുള്ള നിശ്ചലചിത്രം",
    photoAlt: "{title} ആൽബത്തിലെ ഫോട്ടോ",
    kinds: {
      video: "വീഡിയോ",
      panorama: "360° പനോരമ",
      tour: "വെർച്വൽ ടൂർ"
    },
    emptyTitle: "ഫോട്ടോകൾ ഉടൻ വരും",
    emptyText: "ചേർക്കുന്ന മുറയ്ക്ക് അവ ഇവിടെ കാണാം.",
    about: "ഈ ആൽബത്തെക്കുറിച്ച്",
    collection: "സമാഹാരം",
    place: "സ്ഥലം",
    date: "തീയതി",
    photographs: "ഫോട്ടോകൾ",
    filmsCount: "ഫിലിമുകൾ",
    credit: "കടപ്പാട്",
    tags: "വിഷയങ്ങൾ",
    allAlbums: "എല്ലാ ആൽബങ്ങളും",
    metaDescription: "{title} ആൽബത്തിലെ {counted}"
  }
};
