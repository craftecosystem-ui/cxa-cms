import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const ne: Translation<typeof en> = {
  metaTitle: "समाचार",
  metaTitlePage: "समाचार, पृष्ठ {page}",
  metaDescription: "केन्द्रका अनुसन्धान निष्कर्ष, नियुक्ति, क्षेत्रकार्यका टिपोट र घोषणाहरू, सबैभन्दा नयाँ पहिले।",
  feedTitleRss: "समाचार (RSS)",
  feedTitleAtom: "समाचार (Atom)",
  crumb: "समाचार",
  eyebrow: "समाचार",
  title: "समाचार",
  deck: "केन्द्रबाट, सबैभन्दा नयाँ पहिले।",
  category: {
    eyebrow: "समाचार",
    deck: "{name} श्रेणीका लेखहरू, सबैभन्दा नयाँ पहिले।",
    metaTitle: "{name}, समाचार",
    notFound: "श्रेणी भेटिएन"
  },
  tag: {
    eyebrow: "समाचारको विषय",
    deck: "{name} विषयका लेखहरू, सबैभन्दा नयाँ पहिले।",
    metaTitle: "{name}, समाचार",
    notFound: "विषय भेटिएन",
    events: { one: "यस विषयका {count} कार्यक्रम", other: "यस विषयका {count} कार्यक्रम" }
  },
  filters: {
    label: "समाचार फिल्टर गर्नुहोस्",
    category: "श्रेणी",
    all: "सबै",
    remove: "यो फिल्टर हटाउनुहोस्"
  },
  readStory: "पूरा समाचार पढ्नुहोस्",
  minutes: { one: "पढ्न {count} मिनेट", other: "पढ्न {count} मिनेट" },
  showing: { one: "{count} लेखमध्ये {shown} देखाइँदै", other: "{count} लेखमध्ये {shown} देखाइँदै" },
  listHeading: "लेखहरू",
  allNews: "सबै समाचार",
  emptyTitle: "पहिलो समाचार छिट्टै आउँदै छ",
  emptyText: "त्यो प्रकाशित भएको थाहा पाउन तलका फिडमध्ये कुनै एउटा पछ्याउनुहोस्।",
  scopeEmptyTitle: "यहाँ अहिलेसम्म केही छैन",
  scopeEmptyText: "यसअन्तर्गत लेख राखिनेबित्तिकै ती यहाँ देखिन्छन्।",
  pastEndTitle: "पृष्ठ {page} छैन",
  firstPage: "पहिलो पृष्ठमा फर्कनुहोस्",
  article: {
    notFound: "लेख भेटिएन",
    updated: "{date} मा अद्यावधिक",
    contents: "यस लेखमा",
    listen: "यो लेख सुन्नुहोस्",
    readNext: "यसपछि पढ्नुहोस्",
    moreIn: "{name} श्रेणीका थप लेखहरू",
    allIn: "{name} श्रेणीका सबै लेखहरू",
    newsletterTitle: "अर्को समाचार, सीधै तपाईंको इनबक्समा।",
    newsletterNote: "मिति र प्रतिवेदन, वर्षमा केही पत्र मात्र।"
  },
  feedsEyebrow: "समाचार पछ्याउनुहोस्",
  feedsTitle: "जुनसुकै फिड रिडर। खाता चाहिँदैन।",
  rss: "RSS फिड",
  atom: "Atom फिड"
};
