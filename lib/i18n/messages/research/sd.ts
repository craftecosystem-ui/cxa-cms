import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const sd: Translation<typeof en> = {
  metaTitle: "تحقيقي ميدان",
  metaDescription:
    "اهي ميدان جن ۾ مرڪز ڪم ڪري ٿو، هر هڪ ۾ هلندڙ منصوبا، ۽ اهي ماڻهو جيڪي انهن سڀني ۾ ڪم ڪن ٿا.",
  crumb: "تحقيق",
  eyebrow: "تحقيق",
  title: "تحقيقي ميدان",
  noun: { singular: "تحقيقي ميدان", plural: "تحقيقي ميدان" },
  emptyTitle: "ڏيکارڻ لاءِ ڪو به تحقيقي ميدان ناهي",
  emptyText: "هن وقت ڏيکارڻ لاءِ ڪو به تحقيقي ميدان ناهي.",
  projectCount: { one: "{count} منصوبو", other: "{count} منصوبا" },
  publicationCount: { one: "{count} اشاعت", other: "{count} اشاعتون" },
  areaDetail: "{projects} ۽ {publications}",
  card: {
    projects: "منصوبا",
    publications: "اشاعتون",
    explore: "هي ميدان ڏسو"
  },
  index: {
    titleThree: "هر دستڪاريءَ کي سمجھڻ جا ٽي طريقا.",
    deck: "هر ميدان پنهنجا منصوبا، اشاعتون ۽ ماڻهو گڏ ڪري ٿو.",
    area: "ميدان {number}",
    projects: { one: "منصوبو", other: "منصوبا" },
    publications: { one: "اشاعت", other: "اشاعتون" },
    projectsLabel: { one: "هن ميدان ۾ {count} منصوبو", other: "هن ميدان ۾ {count} منصوبا" },
    publicationsLabel: { one: "هن ميدان ۾ {count} اشاعت", other: "هن ميدان ۾ {count} اشاعتون" },
    scienceName: "KalaVigyan",
    scienceTitle: "دستڪاريءَ جي سائنس",
    scienceText: "هر مواد ڇا ڪري ٿو ۽ ڇو، اهو KalaVigyan تي پڙهو."
  },
  area: {
    notFound: "تحقيقي ميدان نه مليو",
    eyebrow: "تحقيقي ميدان {number}",
    atAGlance: "هڪ نظر ۾",
    scienceTitle: "دابو ڇپائيءَ جي سائنس",
    scienceText: "دابوءَ جو اندراج KalaVigyan تي پڙهو.",
    peopleEyebrow: "ماڻهو",
    peopleTitle: "هن ميدان ۾ ڪم ڪندڙ ماڻهو",
    peopleMore: "هن ميدان جي هر منصوبي جي صفحي تي ان جي پوري ٽيم درج آهي.",
    othersEyebrow: "تحقيق",
    othersTwo: "ٻيا ٻه ميدان",
    othersTitle: "ٻيا تحقيقي ميدان",
    allAreas: "سڀ تحقيقي ميدان"
  }
};
