import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/events/en";

export const sa: Translation<typeof en> = {
  metaTitle: "कार्यक्रमाः",
  metaTitleYear: "{year} वर्षस्य कार्यक्रमाः",
  metaTitlePage: "कार्यक्रमाः, पृष्ठम् {page}",
  metaDescription: "केन्द्रस्य कार्यशालाः, सङ्गोष्ठ्यः, व्याख्यानानि च — यानि आगमिष्यन्ति, यानि च सम्पन्नानि।",
  metaDescriptionYear: "{year} वर्षे केन्द्रेण आयोजितं नियोजितं च सर्वम्।",
  crumb: "कार्यक्रमाः",
  eyebrow: "दैनन्दिनी",
  title: "कार्यक्रमाः",
  deck: "कार्यशालाः, सङ्गोष्ठ्यः, व्याख्यानानि च। सर्वे समयाः भारतीयमानकसमयानुसारम्।",
  upcoming: "आगामिनः कार्यक्रमाः",
  past: "सम्पन्नाः कार्यक्रमाः",
  albums: "छायाचित्र-सञ्चयाः",
  soonTitle: "अग्रिमा तिथिः अद्यापि न उद्घोषिता।",
  soonText: "निश्चयानन्तरं सा अत्र दर्शयिष्यते।",
  soonAction: "वार्तापत्रं प्राप्नोतु",
  running: "अधुना प्रचलति",
  upcomingNoMatch: "आगामिषु कार्यक्रमेषु किमपि अनुरूपं नास्ति।",
  upcomingCap: "कार्यक्रमाः — {count} मध्ये प्रथमाः {shown} दर्शिताः। शिष्टान् द्रष्टुं किञ्चित् वर्षं चिनोतु।",
  showingAll: {
    one: "एकः एव सम्पन्नः कार्यक्रमः दर्शितः",
    other: "सम्पन्नाः कार्यक्रमाः — सर्वं दर्शितम् (सङ्ख्या: {count})"
  },
  showingRange: "सम्पन्नाः कार्यक्रमाः — आहत्य: {count}; दर्शिताः क्रमाङ्काः: {first}–{last}",
  pastEndTitle: "पृष्ठम् {page} नास्ति",
  firstPage: "प्रथमं पृष्ठं प्रति प्रत्यागच्छतु",
  noMatchTitle: "कोऽपि कार्यक्रमः अनुरूपः नास्ति",
  noMatchText: "अन्यत् वर्षं विषयं वा चिनोतु।",
  clear: "फिल्टरान् अपाकरोतु",
  event: {
    notFound: "कार्यक्रमः न लब्धः",
    eyebrow: "कार्यक्रमः",
    dateFact: "{year}, भारतीयमानकसमयः",
    facts: {
      speakers: { one: "वक्ता", other: "वक्तारः" },
      sessions: { one: "सत्रम्", other: "सत्राणि" },
      photographs: { one: "छायाचित्रम्", other: "छायाचित्राणि" }
    },
    programme: "कार्यसूची",
    programmeNote: "सत्राणां समयाः भारतीयमानकसमयानुसारम्।",
    timeTbc: "समयः अद्यापि न निश्चितः",
    speakers: "वक्तारः",
    videos: { one: "चलच्चित्रम्", other: "चलच्चित्राणि" },
    videoTitle: "चलच्चित्रम्: {title}",
    finished: "सम्पन्नः",
    finishedTitle: "अयं कार्यक्रमः सम्पन्नः।",
    finishedText: "तस्य छायाचित्राणि अधः सन्ति।",
    photographs: "छायाचित्राणि",
    calendar: "दिनदर्शिकायां योजयतु",
    details: "विवरणम्",
    format: "स्वरूपम्",
    venue: "आयोजन-स्थलम्",
    address: "सङ्केतः",
    map: "मानचित्रे",
    mapLink: "स्थानं मानचित्रे उद्घाटयतु",
    online: "सम्मिलन-लिङ्कम्",
    onlineLink: "अन्तर्जाल-कक्षम् उद्घाटयतु",
    capacity: "क्षमता",
    places: { one: "आसन-सङ्ख्या: {count}", other: "आसन-सङ्ख्या: {count}" },
    topics: "विषयाः",
    fromEvent: "कार्यक्रमात्",
    pictures: "चित्राणि",
    openImage: "छायाचित्रम् {n} (आहत्य: {count}) पूर्ण-दर्शनपटले उद्घाटयतु",
    openImageDescribed: "छायाचित्रम् {n} (आहत्य: {count}) पूर्ण-दर्शनपटले उद्घाटयतु: {text}",
    switchedOff: "अधुना सम्पूर्णे जालस्थाने पञ्जीकरणं निष्क्रियम्।"
  },
  modes: {
    IN_PERSON: "प्रत्यक्षम्",
    ONLINE: "अन्तर्जालेन",
    HYBRID: "प्रत्यक्षम् अन्तर्जालेन च"
  },
  filters: {
    label: "दैनन्दिन्यां फिल्टरस्य प्रयोगं करोतु",
    year: "वर्षम्",
    allYears: "सर्वाणि वर्षाणि",
    remove: "इमं फिल्टरम् अपाकरोतु"
  }
};
