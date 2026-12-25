import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const sd: Translation<typeof en> = {
  metaTitle: "خبرون",
  metaTitlePage: "خبرون، صفحو {page}",
  metaDescription: "مرڪز طرفان تحقيق جا نتيجا، مقرريون، ميداني ڪم جون يادداشتون ۽ اعلان، سڀ کان تازا پهرين.",
  feedTitleRss: "خبرون (RSS)",
  feedTitleAtom: "خبرون (Atom)",
  crumb: "خبرون",
  eyebrow: "خبرون",
  title: "خبرون",
  deck: "مرڪز طرفان، سڀ کان تازيون پهرين.",
  category: {
    eyebrow: "خبرون",
    deck: "{name} زمري ۾ درج مضمون، سڀ کان تازا پهرين.",
    metaTitle: "{name}، خبرون",
    notFound: "زمرو نه مليو"
  },
  tag: {
    eyebrow: "خبرن جو موضوع",
    deck: "{name} موضوع تي مضمون، سڀ کان تازا پهرين.",
    metaTitle: "{name}، خبرون",
    notFound: "موضوع نه مليو",
    events: { one: "هن موضوع تي {count} تقريب", other: "هن موضوع تي {count} تقريبون" }
  },
  filters: {
    label: "خبرون فلٽر ڪريو",
    category: "زمرو",
    all: "سڀ",
    remove: "هي فلٽر هٽايو"
  },
  readStory: "پوري خبر پڙهو",
  minutes: { one: "پڙهڻ ۾ {count} منٽ", other: "پڙهڻ ۾ {count} منٽ" },
  showing: { one: "{count} مضمون مان {shown} ڏيکاريو پيو وڃي", other: "{count} مضمونن مان {shown} ڏيکاريا پيا وڃن" },
  listHeading: "مضمون",
  allNews: "سڀ خبرون",
  emptyTitle: "پهرين خبر جلد اچي رهي آهي",
  emptyText: "ان جي شايع ٿيڻ جي اطلاع لاءِ هيٺ ڏنل ڪنهن فيڊ کي فالو ڪريو.",
  scopeEmptyTitle: "هتي اڃا ڪجھ به ناهي",
  scopeEmptyText: "جيئن ئي ان هيٺ ڪو مضمون درج ٿيندو، اهو هتي نظر ايندو.",
  pastEndTitle: "صفحو {page} موجود ناهي",
  firstPage: "پهرين صفحي ڏانهن واپس وڃو",
  article: {
    notFound: "مضمون نه مليو",
    updated: "تجديد: {date}",
    contents: "هن مضمون ۾",
    listen: "هي مضمون ٻڌو",
    readNext: "ان کان پوءِ پڙهو",
    moreIn: "{name} جا ٻيا مضمون",
    allIn: "{name} جا سڀ مضمون",
    newsletterTitle: "ايندڙ خبر، توهان جي ان باڪس ۾.",
    newsletterNote: "تاريخون ۽ رپورٽون، سال ۾ ڪجھ خط."
  },
  feedsEyebrow: "خبرون فالو ڪريو",
  feedsTitle: "ڪو به فيڊ ريڊر. ڪنهن کاتي جي ضرورت ناهي.",
  rss: "RSS فيڊ",
  atom: "Atom فيڊ"
};
