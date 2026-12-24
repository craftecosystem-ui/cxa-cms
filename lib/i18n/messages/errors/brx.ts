import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const brx: Translation<typeof en> = {
  notFound: {
    eyebrow: "गोरोन्थि 404",
    title: "बे बिलाइया दा बेयाव गैया",
    body: "थंखौ लिरनायनि उनाव बेयो सोलायनो हागौ, एबा बे मुवाखौ बोखारनाय जानो हागौ। नागिरब्ला सरासनस्रायै बेखौ मोनो — बाथ्राफोरा जायफोरावबो दाबो बे वेबसाइटआवनो गुबुन थंआव दं।",
    search: "वेबसाइटआव नागिर",
    home: "गाहाय बिलाइआव थां",
    placesHeading: "गासैनिख्रुइ बांसिन लिंक होनाय जायगाफोर",
    places: {
      research: "बिजिरसंनायनि बिथिंफोर",
      projects: "सानखांखिफोर",
      publications: "दिहुन्नायफोर",
      people: "सुबुंफोर",
      craftExplorer: "सिल्प नायसंग्रा",
      news: "खौरांफोर",
      events: "हाबाफारिफोर",
      contact: "फोनांजाब"
    }
  },
  error: {
    eyebrow: "माबा गोरोन्थि जाबाय",
    title: "बे बिलाइखौ लोड खालामनो हायाखै",
    body: "गोरोन्थिआ जोंनि फारसेनि, नोंथांनि नङा। फिन नाजाब्ला सरासनस्रायै खामानि मावो — गुदि जेंनाआ सरासनस्रायै इसे समनि थाखायसो थायो।",
    reference: "थिननाय: {digest}",
    retry: "फिन नाजा",
    home: "गाहाय बिलाइआव थां"
  }
};
