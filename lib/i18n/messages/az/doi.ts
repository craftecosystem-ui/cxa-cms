import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/az/en";

export const doi: Translation<typeof en> = {
  metaTitle: "A–Z सूची",
  metaDescription:
    "साइट पर सारा किश, अक्खरें दी तरतीब कन्नै इक्कै सूची च: शिल्प, शोध खेत्तर, परियोजनां, लोक, प्रकाशन, कार्यक्रम ते सफे।",
  crumb: "A–Z सूची",
  eyebrow: "सूची",
  title: "A–Z सूची",
  deck: {
    one: "साइट पर सारा किश, इक्कै सूची च। {count} प्रविश्टी।",
    other: "साइट पर सारा किश, इक्कै सूची च। {count} प्रविश्टियां।"
  },
  letters: "अक्खर",
  noEntries: "कोई प्रविश्टी नेईं",
  otherGloss: "अंक, निशान ते A–Z थमां बाह्र दे अक्खर",
  kinds: {
    craft: "शिल्प",
    research: "शोध खेत्तर",
    project: "परियोजना",
    person: "माह्नू",
    publication: "प्रकाशन",
    event: "कार्यक्रम",
    page: "सफा"
  },
  sections: {
    home: "मुक्ख सफा",
    about: "केंदर बारै",
    research: "शोध खेत्तर",
    projects: "परियोजनां",
    people: "लोक",
    publications: "प्रकाशन",
    craftExplorer: "शिल्प खोजी",
    gallery: "गैलरी",
    news: "खबरां",
    events: "कार्यक्रम",
    contact: "राबता",
    newsletter: "केंदर दा न्यूजलैटर",
    search: "तलाश",
    credits: "फोटुएं दा आभार",
    az: "A–Z सूची"
  },
  elsewhere: {
    news: "खबरां तरीक दे मताबक {newsroom} पर दित्तियां गेदियां न।",
    newsroom: "‘खबरां’ सफे",
    gallery: "एल्बम {gallery} च न।",
    galleryLink: "गैलरी"
  }
};
