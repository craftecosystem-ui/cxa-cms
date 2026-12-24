import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const ne: Translation<typeof en> = {
  notFound: {
    eyebrow: "त्रुटि 404",
    title: "त्यो पृष्ठ अब यहाँ छैन",
    body: "यो ठेगाना लेखिएपछि बदलिएको हुन सक्छ, वा त्यो सामग्री हटाइएको हुन सक्छ। खोज्दा प्रायः भेटिन्छ — सामग्री लगभग सधैं फरक ठेगानामा यसै वेबसाइटमा हुन्छ।",
    search: "वेबसाइटमा खोज्नुहोस्",
    home: "मुख्य पृष्ठमा जानुहोस्",
    placesHeading: "सबैभन्दा धेरै लिङ्क गरिएका पृष्ठहरू",
    places: {
      research: "अनुसन्धान क्षेत्रहरू",
      projects: "परियोजनाहरू",
      publications: "प्रकाशनहरू",
      people: "व्यक्तिहरू",
      craftExplorer: "हस्तकला अन्वेषक",
      news: "समाचार",
      events: "कार्यक्रमहरू",
      contact: "सम्पर्क"
    }
  },
  error: {
    eyebrow: "केही गडबड भयो",
    title: "यो पृष्ठ लोड हुन सकेन",
    body: "यो त्रुटि हाम्रो तर्फबाट हो, तपाईंको तर्फबाट होइन। फेरि प्रयास गर्दा प्रायः काम गर्छ — यस्तो समस्या प्रायः क्षणिक हुन्छ।",
    reference: "सन्दर्भ: {digest}",
    retry: "फेरि प्रयास गर्नुहोस्",
    home: "मुख्य पृष्ठमा जानुहोस्"
  }
};
