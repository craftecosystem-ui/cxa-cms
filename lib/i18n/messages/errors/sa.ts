import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const sa: Translation<typeof en> = {
  notFound: {
    eyebrow: "दोषः 404",
    title: "तत् पृष्ठम् इदानीम् अत्र नास्ति",
    body: "अयं सङ्केतः लेखनानन्तरं परिवर्तितः स्यात्, सा सामग्री वा अपाकृता स्यात्। अन्वेषणेन प्रायः सा लभ्यते — सामग्री प्रायः सर्वदा अस्मिन् एव जालस्थाने भिन्ने सङ्केते भवति।",
    search: "जालस्थाने अन्विष्यतु",
    home: "मुख्यपृष्ठं गच्छतु",
    placesHeading: "अत्यनुबद्धानि पृष्ठानि",
    places: {
      research: "अनुसन्धानक्षेत्राणि",
      projects: "परियोजनाः",
      publications: "प्रकाशनानि",
      people: "जनाः",
      craftExplorer: "हस्तकला-अन्वेषकः",
      news: "वार्ताः",
      events: "कार्यक्रमाः",
      contact: "सम्पर्कः"
    }
  },
  error: {
    eyebrow: "कश्चन दोषः जातः",
    title: "इदं पृष्ठं प्रदर्शयितुं न शक्तम्",
    body: "दोषः अस्माकं पक्षे अस्ति, न तु उपयोक्तुः पक्षे। पुनः प्रयत्ने प्रायः कार्यं सिध्यति — एषा समस्या प्रायः क्षणिका भवति।",
    reference: "सन्दर्भसङ्ख्या: {digest}",
    retry: "पुनः प्रयतताम्",
    home: "मुख्यपृष्ठं गच्छतु"
  }
};
