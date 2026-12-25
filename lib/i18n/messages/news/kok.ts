import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const kok: Translation<typeof en> = {
  metaTitle: "खबरो",
  metaTitlePage: "खबरो, पान {page}",
  metaDescription: "केंद्रा कडल्यान संशोधनाचे निश्कर्श, नेमणुको, क्षेत्रकामाच्यो टिपो आनी घोशणा, सगळ्यांत नवें पयलीं.",
  feedTitleRss: "खबरो (RSS)",
  feedTitleAtom: "खबरो (Atom)",
  crumb: "खबरो",
  eyebrow: "खबरो",
  title: "खबरो",
  deck: "केंद्रा कडल्यान, सगळ्यांत नवें पयलीं.",
  category: {
    eyebrow: "खबरो",
    deck: "{name} ह्या वर्गांतले लेख, सगळ्यांत नवें पयलीं.",
    metaTitle: "{name}, खबरो",
    notFound: "वर्ग मेळ्ळो ना"
  },
  tag: {
    eyebrow: "खबरांचो विशय",
    deck: "{name} ह्या विशयाचे लेख, सगळ्यांत नवें पयलीं.",
    metaTitle: "{name}, खबरो",
    notFound: "विशय मेळ्ळो ना",
    events: { one: "ह्या विशयाचेर {count} कार्यक्रम", other: "ह्या विशयाचेर {count} कार्यक्रम" }
  },
  filters: {
    label: "खबरांक फिल्टर लायात",
    category: "वर्ग",
    all: "सगळे",
    remove: "हो फिल्टर काडात"
  },
  readStory: "पुराय खबर वाचात",
  minutes: { one: "वाचपाक {count} मिनीट", other: "वाचपाक {count} मिनटां" },
  showing: { one: "{count} लेखा पैकीं {shown} दाखयतात", other: "{count} लेखां पैकीं {shown} दाखयतात" },
  listHeading: "लेख",
  allNews: "सगळ्यो खबरो",
  emptyTitle: "पयली खबर येवपाची आसा",
  emptyText: "ती उजवाडायल्या बरोबर कळूंक, सकयल्या एखाद्या फीडाचेर नदर दवरात.",
  scopeEmptyTitle: "हांगा अजून कांयच ना",
  scopeEmptyText: "हाचे खाला लेख घाल्ल्या बरोबर ते हांगा दिसूंक लागतात.",
  pastEndTitle: "{page} क्रमांकाचें पान ना",
  firstPage: "पयल्या पानार परत वचात",
  article: {
    notFound: "लेख मेळ्ळो ना",
    updated: "निमाणो बदल {date}",
    contents: "ह्या लेखांत",
    listen: "हो लेख आयकात",
    readNext: "फुडें वाचात",
    moreIn: "{name} ह्या वर्गांतले आनीक लेख",
    allIn: "{name} ह्या वर्गांतले सगळे लेख",
    newsletterTitle: "फुडली खबर, तुमच्या इनबॉक्सांत.",
    newsletterNote: "तारखो आनी अहवाल, वर्सांतल्यान थोडींच पत्रां."
  },
  feedsEyebrow: "खबरांचेर नदर दवरात",
  feedsTitle: "खंयचोय फीड रीडर. खातें जायना.",
  rss: "RSS फीड",
  atom: "Atom फीड"
};
