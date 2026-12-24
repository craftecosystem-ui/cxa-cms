import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const sd: Translation<typeof en> = {
  notFound: {
    eyebrow: "غلطي 404",
    title: "اهو صفحو هاڻي هتي ناهي",
    body: "ٿي سگھي ٿو ته لکڻ کان پوءِ هي پتو بدلجي ويو هجي، يا اها شيءِ هٽائي وئي هجي. ڳولا سان اها عام طور ملي ويندي آهي — مواد لڳ ڀڳ هميشه سائيٽ تي ئي هوندو آهي، رڳو ڪنهن ٻئي پتي تي.",
    search: "سائيٽ ۾ ڳوليو",
    home: "مک صفحي تي وڃو",
    placesHeading: "سڀ کان وڌيڪ ڳنڍيل حصا",
    places: {
      research: "تحقيقي ميدان",
      projects: "منصوبا",
      publications: "اشاعتون",
      people: "ماڻهو",
      craftExplorer: "دستڪاريءَ جي دريافت",
      news: "خبرون",
      events: "تقريبون",
      contact: "رابطو"
    }
  },
  error: {
    eyebrow: "ڪجھ غلط ٿي ويو",
    title: "هي صفحو کلي نه سگھيو",
    body: "خرابي اسان جي پاسي آهي، توهان جي نه. ٻيهر ڪوشش ڪرڻ سان اڪثر ڪم ٿي ويندو آهي — اصل مسئلو عام طور ٿوري دير جو هوندو آهي.",
    reference: "حوالو: {digest}",
    retry: "ٻيهر ڪوشش ڪريو",
    home: "مک صفحي تي وڃو"
  }
};
