import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const te: Translation<typeof en> = {
  metaTitle: "వార్తలు",
  metaTitlePage: "వార్తలు, పేజీ {page}",
  metaDescription:
    "కేంద్రం నుండి పరిశోధనలో తేలిన విషయాలు, నియామకాలు, క్షేత్ర అధ్యయన గమనికలు, ప్రకటనలు — కొత్తవి ముందు.",
  feedTitleRss: "వార్తలు (RSS)",
  feedTitleAtom: "వార్తలు (Atom)",
  crumb: "వార్తలు",
  eyebrow: "వార్తలు",
  title: "వార్తలు",
  deck: "కేంద్రం నుండి, కొత్తవి ముందు.",
  category: {
    eyebrow: "వార్తలు",
    deck: "{name} వర్గంలోని వ్యాసాలు, కొత్తవి ముందు.",
    metaTitle: "{name}, వార్తలు",
    notFound: "వర్గం కనుగొనబడలేదు"
  },
  tag: {
    eyebrow: "వార్తా అంశం",
    deck: "{name} అంశంపై వ్యాసాలు, కొత్తవి ముందు.",
    metaTitle: "{name}, వార్తలు",
    notFound: "అంశం కనుగొనబడలేదు",
    events: { one: "ఈ అంశంపై {count} కార్యక్రమం", other: "ఈ అంశంపై {count} కార్యక్రమాలు" }
  },
  filters: {
    label: "వార్తలను ఫిల్టర్ చేయండి",
    category: "వర్గం",
    all: "అన్నీ",
    remove: "ఈ ఫిల్టర్‌ను తొలగించండి"
  },
  readStory: "వార్తను చదవండి",
  minutes: { one: "{count} నిమిషం పఠనం", other: "{count} నిమిషాల పఠనం" },
  showing: { one: "{count} వ్యాసంలో {shown} చూపబడుతోంది", other: "{count} వ్యాసాలలో {shown} చూపబడుతున్నాయి" },
  listHeading: "వ్యాసాలు",
  allNews: "అన్ని వార్తలు",
  emptyTitle: "మొదటి వార్త త్వరలో రానుంది",
  emptyText: "అది ప్రచురించబడినప్పుడు తెలుసుకోవడానికి, కింది ఫీడ్‌లలో ఒకదాన్ని అనుసరించండి.",
  scopeEmptyTitle: "ఇక్కడ ఇంకా ఏమీ లేదు",
  scopeEmptyText: "దీని కింద వ్యాసాలు చేర్చబడగానే అవి ఇక్కడ కనిపిస్తాయి.",
  pastEndTitle: "పేజీ {page} లేదు",
  firstPage: "మొదటి పేజీకి తిరిగి వెళ్ళండి",
  article: {
    notFound: "వ్యాసం కనుగొనబడలేదు",
    updated: "నవీకరించబడింది: {date}",
    contents: "ఈ వ్యాసంలో",
    listen: "ఈ వ్యాసాన్ని వినండి",
    readNext: "తదుపరి చదవండి",
    moreIn: "{name}: మరిన్ని వ్యాసాలు",
    allIn: "{name}: అన్ని వ్యాసాలు",
    newsletterTitle: "తదుపరి వార్త, మీ ఇన్‌బాక్స్‌లో.",
    newsletterNote: "కార్యక్రమ తేదీలు, నివేదికలు — ఏడాదికి కొన్ని లేఖలు."
  },
  feedsEyebrow: "వార్తలను అనుసరించండి",
  feedsTitle: "ఏ ఫీడ్ రీడర్ అయినా సరిపోతుంది. ఖాతా అవసరం లేదు.",
  rss: "RSS ఫీడ్",
  atom: "Atom ఫీడ్"
};
