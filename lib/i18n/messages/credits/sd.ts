import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const sd: Translation<typeof en> = {
  metaTitle: "تصويرن جو اعتراف",
  metaDescription:
    "هن سائيٽ تي استعمال ٿيل هر تصوير، ان جي فوٽوگرافر، ان لائسنس جنهن تحت اها شايع ٿيل آهي، ۽ اصل فائل جي لنڪ سميت.",
  crumb: "تصويرن جو اعتراف",
  eyebrow: "ماخذ",
  title: "تصويرن جو اعتراف",
  deck: "هر تصوير، ان جا فوٽوگرافر ۽ ان جو لائسنس.",
  facts: {
    credited: "اعتراف سان تصويرون",
    attribution: "اعتراف درج ڪرڻ لازمي",
    free: "شرطن کان آزاد",
    licences: "لائسنس جا قسم"
  },
  attribution: {
    badge: "اعتراف درج ڪرڻ لازمي",
    text:
      "CC BY ۽ BY-SA. فوٽوگرافر ۽ لائسنس جو نالو ڏيو، ۽ لائسنس جي لنڪ ڏيو. BY-SA تحت آيل ڪم ساڳئي لائسنس تحت ونڊڻ لازمي آهي."
  },
  free: {
    badge: "ڪنهن به شرط کان سواءِ",
    text: "عوامي ملڪيت ۽ CC0. ڪجھ به لازمي ناهي، پر اعتراف درج ڪرڻ سان ٻين کي اصل فائل ڳولڻ ۾ مدد ملي ٿي."
  },
  photograph: "تصوير: {author}",
  noAuthor: "فوٽوگرافر جو نالو درج ناهي",
  licence: "لائسنس: {licence}",
  original: "Wikimedia Commons تي {title} جي اصل فائل",
  originalElsewhere: "{title} جي اصل فائل",
  opensInNewTab: "(نئين ٽيب ۾ کلندو)"
};
