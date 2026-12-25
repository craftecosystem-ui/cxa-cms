import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const sa: Translation<typeof en> = {
  metaTitle: "वार्ताः",
  metaTitlePage: "वार्ताः, पृष्ठम् {page}",
  metaDescription: "केन्द्रस्य अनुसन्धान-निष्कर्षाः, नियुक्तयः, क्षेत्रकार्य-टिप्पण्यः, उद्घोषणाः च, नवीनतमाः प्रथमम्।",
  feedTitleRss: "वार्ताः (RSS)",
  feedTitleAtom: "वार्ताः (Atom)",
  crumb: "वार्ताः",
  eyebrow: "वार्ताः",
  title: "वार्ताः",
  deck: "केन्द्रात्, नवीनतमाः प्रथमम्।",
  category: {
    eyebrow: "वार्ताः",
    deck: "{name} — अस्य वर्गस्य लेखाः, नवीनतमाः प्रथमम्।",
    metaTitle: "{name}, वार्ताः",
    notFound: "वर्गः न लब्धः"
  },
  tag: {
    eyebrow: "वार्ता-विषयः",
    deck: "{name} — अस्य विषयस्य लेखाः, नवीनतमाः प्रथमम्।",
    metaTitle: "{name}, वार्ताः",
    notFound: "विषयः न लब्धः",
    events: { one: "अस्मिन् विषये कार्यक्रम-सङ्ख्या: {count}", other: "अस्मिन् विषये कार्यक्रम-सङ्ख्या: {count}" }
  },
  filters: {
    label: "वार्तासु फिल्टरस्य प्रयोगं करोतु",
    category: "वर्गः",
    all: "सर्वम्",
    remove: "इमं फिल्टरम् अपाकरोतु"
  },
  readStory: "पूर्णां वार्तां पठतु",
  minutes: { one: "पठनाय निमेष-सङ्ख्या: {count}", other: "पठनाय निमेष-सङ्ख्या: {count}" },
  showing: {
    one: "लेखाः — {count} मध्ये दर्शित-सङ्ख्या: {shown}",
    other: "लेखाः — {count} मध्ये दर्शित-सङ्ख्या: {shown}"
  },
  listHeading: "लेखाः",
  allNews: "सर्वाः वार्ताः",
  emptyTitle: "प्रथमा वार्ता शीघ्रम् आगमिष्यति",
  emptyText: "सा प्रकाशिता इति ज्ञातुम् अधःस्थं कञ्चित् फीडम् अनुसरतु।",
  scopeEmptyTitle: "अत्र अद्यापि किमपि नास्ति",
  scopeEmptyText: "अस्य अन्तर्गतं लेखे योजिते एव लेखाः अत्र दृश्यन्ते।",
  pastEndTitle: "पृष्ठम् {page} नास्ति",
  firstPage: "प्रथमं पृष्ठं प्रति प्रत्यागच्छतु",
  article: {
    notFound: "लेखः न लब्धः",
    updated: "अन्तिमपरिवर्तनम्: {date}",
    contents: "अस्मिन् लेखे",
    listen: "इमं लेखं शृणोतु",
    readNext: "अग्रे पठतु",
    moreIn: "{name} — अस्मिन् वर्गे अधिकाः लेखाः",
    allIn: "{name} — अस्य वर्गस्य सर्वे लेखाः",
    newsletterTitle: "अग्रिमा वार्ता, भवदीयायां पत्रपेटिकायाम्।",
    newsletterNote: "तिथयः प्रतिवेदनानि च, वर्षे कतिपयानि पत्राणि।"
  },
  feedsEyebrow: "वार्ताः अनुसरतु",
  feedsTitle: "कोऽपि फीड-पाठकः। प्रवेशः न आवश्यकः।",
  rss: "RSS फीडः",
  atom: "Atom फीडः"
};
