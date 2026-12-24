import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const kok: Translation<typeof en> = {
  notFound: {
    eyebrow: "चूक 404",
    title: "हें पान आतां हांगा ना",
    body: "हो पत्तो बरयल्या उपरांत बदल्लो आसूं येता, वा तो मजकूर काडून उडयलो आसूं येता. सोदल्यार तो चड करून मेळटा — मजकूर जवळ जवळ सदांच वेगळ्या पत्त्यार ह्याच संकेतथळार आसता.",
    search: "संकेतथळार सोदात",
    home: "मुखेल पानार वचात",
    placesHeading: "सगळ्यांत चड लिंक केल्लीं पानां",
    places: {
      research: "संशोधन क्षेत्रां",
      projects: "प्रकल्प",
      publications: "प्रकाशनां",
      people: "मनशां",
      craftExplorer: "हस्तकला अन्वेशक",
      news: "खबरो",
      events: "कार्यक्रम",
      contact: "संपर्क"
    }
  },
  error: {
    eyebrow: "कांय तरी चुकलें",
    title: "हें पान लोड जावंक ना",
    body: "ही चूक आमचे वटेन आसा, तुमचे वटेन न्हय. परत यत्न केल्यार चड करून पान उगडटा — असली अडचण चड करून थोडो वेळ आसता.",
    reference: "संदर्भ: {digest}",
    retry: "परत यत्न करात",
    home: "मुखेल पानार वचात"
  }
};
