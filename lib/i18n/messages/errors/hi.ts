import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const hi: Translation<typeof en> = {
  notFound: {
    eyebrow: "त्रुटि 404",
    title: "यह पृष्ठ अब यहाँ नहीं है",
    body: "हो सकता है कि यह पता लिखे जाने के बाद बदल गया हो, या वह सामग्री हटा दी गई हो। खोजने पर प्रायः मिल जाती है — सामग्री लगभग हमेशा किसी दूसरे पते पर इसी साइट पर मौजूद रहती है।",
    search: "साइट में खोजें",
    home: "मुखपृष्ठ पर जाएँ",
    placesHeading: "सबसे अधिक देखे जाने वाले पृष्ठ",
    places: {
      research: "अनुसंधान क्षेत्र",
      projects: "परियोजनाएँ",
      publications: "प्रकाशन",
      people: "लोग",
      craftExplorer: "शिल्प अन्वेषक",
      news: "समाचार",
      events: "कार्यक्रम",
      contact: "संपर्क"
    }
  },
  error: {
    eyebrow: "कुछ गड़बड़ हो गई",
    title: "यह पृष्ठ लोड नहीं हो सका",
    body: "गड़बड़ी हमारी ओर से है, आपकी ओर से नहीं। दोबारा प्रयास करने पर अक्सर पृष्ठ खुल जाता है — ऐसी समस्या प्रायः कुछ क्षणों की होती है।",
    reference: "संदर्भ: {digest}",
    retry: "फिर से प्रयास करें",
    home: "मुखपृष्ठ पर जाएँ"
  }
};
