import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const mr: Translation<typeof en> = {
  notFound: {
    eyebrow: "त्रुटी 404",
    title: "हे पान आता येथे नाही",
    body: "हा पत्ता लिहून ठेवल्यानंतर बदलला असेल, किंवा तो मजकूर काढून टाकला असेल. शोध घेतल्यास तो सहसा सापडतो — मजकूर जवळजवळ नेहमीच वेगळ्या पत्त्यावर याच संकेतस्थळावर असतो.",
    search: "संकेतस्थळावर शोधा",
    home: "मुख्यपृष्ठावर जा",
    placesHeading: "सर्वाधिक लिंक केली जाणारी पाने",
    places: {
      research: "संशोधन क्षेत्रे",
      projects: "प्रकल्प",
      publications: "प्रकाशने",
      people: "व्यक्ती",
      craftExplorer: "हस्तकला अन्वेषक",
      news: "बातम्या",
      events: "कार्यक्रम",
      contact: "संपर्क"
    }
  },
  error: {
    eyebrow: "काहीतरी चुकले",
    title: "हे पान लोड होऊ शकले नाही",
    body: "ही चूक आमच्या बाजूची आहे, आपली नाही. पुन्हा प्रयत्न केल्यास अनेकदा पान उघडते — अशी अडचण सहसा क्षणिक असते.",
    reference: "संदर्भ: {digest}",
    retry: "पुन्हा प्रयत्न करा",
    home: "मुख्यपृष्ठावर जा"
  }
};
