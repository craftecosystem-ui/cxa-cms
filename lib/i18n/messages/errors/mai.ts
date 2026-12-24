import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const mai: Translation<typeof en> = {
  notFound: {
    eyebrow: "त्रुटि 404",
    title: "ई पृष्ठ आब एतय नहि अछि",
    body: "भऽ सकैत अछि जे ई पता लिखल गेलाक बाद बदलि गेल हो, वा ओ सामग्री हटा देल गेल हो। ताकला पर प्रायः भेटि जाइत अछि — सामग्री लगभग सदिखन कोनो दोसर पता पर एही साइट पर रहैत अछि।",
    search: "साइटमे ताकू",
    home: "मुख्य पृष्ठ पर जाउ",
    placesHeading: "सभसँ बेसी लिंक कएल गेल पृष्ठ",
    places: {
      research: "अनुसंधान क्षेत्र",
      projects: "परियोजना सभ",
      publications: "प्रकाशन",
      people: "लोक",
      craftExplorer: "शिल्प अन्वेषक",
      news: "समाचार",
      events: "कार्यक्रम",
      contact: "संपर्क"
    }
  },
  error: {
    eyebrow: "किछु गड़बड़ भऽ गेल",
    title: "ई पृष्ठ लोड नहि भऽ सकल",
    body: "गड़बड़ी हमरा सभक दिससँ अछि, अहाँक दिससँ नहि। फेरसँ प्रयास कएला पर प्रायः पृष्ठ खुजि जाइत अछि — एहन समस्या बेसीकाल किछु क्षणक होइत अछि।",
    reference: "संदर्भ: {digest}",
    retry: "फेरसँ प्रयास करू",
    home: "मुख्य पृष्ठ पर जाउ"
  }
};
