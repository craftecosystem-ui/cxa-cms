import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const gu: Translation<typeof en> = {
  metaTitle: "સમાચાર",
  metaTitlePage: "સમાચાર, પૃષ્ઠ {page}",
  metaDescription: "કેન્દ્ર તરફથી સંશોધનનાં તારણો, નિમણૂકો, ક્ષેત્રકાર્યની નોંધો અને ઘોષણાઓ, નવાથી જૂના ક્રમમાં.",
  feedTitleRss: "સમાચાર (RSS)",
  feedTitleAtom: "સમાચાર (Atom)",
  crumb: "સમાચાર",
  eyebrow: "સમાચાર",
  title: "સમાચાર",
  deck: "કેન્દ્ર તરફથી, નવાથી જૂના ક્રમમાં.",
  category: {
    eyebrow: "સમાચાર",
    deck: "{name} શ્રેણીમાં મુકાયેલા લેખો, નવાથી જૂના ક્રમમાં.",
    metaTitle: "{name}, સમાચાર",
    notFound: "શ્રેણી મળી નથી"
  },
  tag: {
    eyebrow: "સમાચારનો વિષય",
    deck: "{name} વિષય સાથે જોડાયેલા લેખો, નવાથી જૂના ક્રમમાં.",
    metaTitle: "{name}, સમાચાર",
    notFound: "વિષય મળ્યો નથી",
    events: { one: "આ વિષય પર {count} કાર્યક્રમ", other: "આ વિષય પર {count} કાર્યક્રમો" }
  },
  filters: {
    label: "સમાચારમાં ફિલ્ટર લગાવો",
    category: "શ્રેણી",
    all: "બધી",
    remove: "આ ફિલ્ટર દૂર કરો"
  },
  readStory: "પૂરો લેખ વાંચો",
  minutes: { one: "{count} મિનિટનું વાંચન", other: "{count} મિનિટનું વાંચન" },
  showing: { one: "{count} લેખમાંથી {shown} અહીં દર્શાવેલ છે", other: "{count} લેખોમાંથી {shown} અહીં દર્શાવેલ છે" },
  listHeading: "લેખો",
  allNews: "બધા સમાચાર",
  emptyTitle: "પહેલો લેખ આવી રહ્યો છે",
  emptyText: "તે પ્રકાશિત થાય ત્યારે જાણ મેળવવા માટે નીચે આપેલ કોઈ ફીડ અનુસરો.",
  scopeEmptyTitle: "અહીં હજી કંઈ નથી",
  scopeEmptyText: "આ હેઠળ લેખ મુકાતાં જ તે અહીં દેખાવા લાગે છે.",
  pastEndTitle: "પૃષ્ઠ {page} અસ્તિત્વમાં નથી",
  firstPage: "પહેલા પૃષ્ઠ પર પાછા જાઓ",
  article: {
    notFound: "લેખ મળ્યો નથી",
    updated: "અપડેટ: {date}",
    contents: "આ લેખમાં",
    listen: "આ લેખ સાંભળો",
    readNext: "હવે આ વાંચો",
    moreIn: "{name} શ્રેણીના વધુ લેખો",
    allIn: "{name} શ્રેણીના બધા લેખો",
    newsletterTitle: "આગામી લેખ, તમારા ઇનબોક્સમાં.",
    newsletterNote: "તારીખો અને અહેવાલો, વર્ષમાં થોડા પત્રો."
  },
  feedsEyebrow: "સમાચારને અનુસરો",
  feedsTitle: "કોઈ પણ ફીડ રીડર. ખાતાની જરૂર નથી.",
  rss: "RSS ફીડ",
  atom: "Atom ફીડ"
};
