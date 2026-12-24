import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const doi: Translation<typeof en> = {
  notFound: {
    eyebrow: "गलती 404",
    title: "एह् सफा हुन इत्थै नेईं ऐ",
    body: "होई सकदा ऐ जे लिखे जाने दे बाद पता बदली गेआ होऐ, जां सामग्री हटाई दित्ती गेई होऐ। तोपने कन्नै आमतौर पर एह् लब्भी जंदा ऐ — सामग्री लगभग हमेशा कुसै होर पते पर साइट पर गै होंदी ऐ।",
    search: "साइट पर तोपो",
    home: "मुक्ख सफे पर जाओ",
    placesHeading: "सब्भै शा मते लिंक कीते जाने आह्ले सफे",
    places: {
      research: "शोध खेत्तर",
      projects: "परियोजनां",
      publications: "प्रकाशन",
      people: "लोक",
      craftExplorer: "शिल्प खोजी",
      news: "खबरां",
      events: "कार्यक्रम",
      contact: "राबता"
    }
  },
  error: {
    eyebrow: "किश गड़बड़ होई गेई",
    title: "एह् सफा लोड नेईं होई सकेआ",
    body: "गलती साढ़े पासेआ ऐ, तुंदे पासेआ नेईं। फ्ही कोशश करने कन्नै अक्सर कम्म बनी जंदा ऐ — असल मसला आमतौर पर थोड़े चिरै दा गै होंदा ऐ।",
    reference: "संदर्भ: {digest}",
    retry: "फ्ही कोशश करो",
    home: "मुक्ख सफे पर जाओ"
  }
};
