import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/news/en";

export const or: Translation<typeof en> = {
  metaTitle: "ସମାଚାର",
  metaTitlePage: "ସମାଚାର, ପୃଷ୍ଠା {page}",
  metaDescription: "କେନ୍ଦ୍ରର ଗବେଷଣାଲବ୍ଧ ଫଳାଫଳ, ନିଯୁକ୍ତି, କ୍ଷେତ୍ର-ଅଧ୍ୟୟନର ଟିପ୍ପଣୀ ଏବଂ ଘୋଷଣା, ନୂଆଗୁଡ଼ିକ ପ୍ରଥମେ।",
  feedTitleRss: "ସମାଚାର (RSS)",
  feedTitleAtom: "ସମାଚାର (Atom)",
  crumb: "ସମାଚାର",
  eyebrow: "ସମାଚାର",
  title: "ସମାଚାର",
  deck: "କେନ୍ଦ୍ରରୁ, ନୂଆଗୁଡ଼ିକ ପ୍ରଥମେ।",
  category: {
    eyebrow: "ସମାଚାର",
    deck: "{name} ଶ୍ରେଣୀର ପ୍ରବନ୍ଧ, ନୂଆଗୁଡ଼ିକ ପ୍ରଥମେ।",
    metaTitle: "{name}, ସମାଚାର",
    notFound: "ଶ୍ରେଣୀ ମିଳିଲା ନାହିଁ"
  },
  tag: {
    eyebrow: "ସମାଚାର ବିଷୟ",
    deck: "{name} ବିଷୟର ପ୍ରବନ୍ଧ, ନୂଆଗୁଡ଼ିକ ପ୍ରଥମେ।",
    metaTitle: "{name}, ସମାଚାର",
    notFound: "ବିଷୟ ମିଳିଲା ନାହିଁ",
    events: { one: "ଏହି ବିଷୟ ଉପରେ {count}ଟି କାର୍ଯ୍ୟକ୍ରମ", other: "ଏହି ବିଷୟ ଉପରେ {count}ଟି କାର୍ଯ୍ୟକ୍ରମ" }
  },
  filters: {
    label: "ସମାଚାର ଫିଲ୍ଟର କରନ୍ତୁ",
    category: "ଶ୍ରେଣୀ",
    all: "ସମସ୍ତ",
    remove: "ଏହି ଫିଲ୍ଟର ହଟାନ୍ତୁ"
  },
  readStory: "ସମ୍ପୂର୍ଣ୍ଣ ସମାଚାର ପଢ଼ନ୍ତୁ",
  minutes: { one: "ପଢ଼ିବାକୁ {count} ମିନିଟ", other: "ପଢ଼ିବାକୁ {count} ମିନିଟ" },
  showing: {
    one: "{count}ଟି ପ୍ରବନ୍ଧ ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି",
    other: "{count}ଟି ପ୍ରବନ୍ଧ ମଧ୍ୟରୁ {shown}ଟି ଦେଖାଯାଉଛି"
  },
  listHeading: "ପ୍ରବନ୍ଧ",
  allNews: "ସମସ୍ତ ସମାଚାର",
  emptyTitle: "ପ୍ରଥମ ସମାଚାର ଆସୁଛି",
  emptyText: "ଏହା ପ୍ରକାଶିତ ହେବା ମାତ୍ରେ ଜାଣିବା ପାଇଁ ତଳେ ଥିବା ଏକ ଫିଡ ଅନୁସରଣ କରନ୍ତୁ।",
  scopeEmptyTitle: "ଏଠାରେ ଏପର୍ଯ୍ୟନ୍ତ କିଛି ନାହିଁ",
  scopeEmptyText: "ଏହା ଅଧୀନରେ କୌଣସି ପ୍ରବନ୍ଧ ପ୍ରକାଶିତ ହେବା ମାତ୍ରେ ତାହା ଏଠାରେ ଦେଖାଯିବ।",
  pastEndTitle: "ପୃଷ୍ଠା {page} ନାହିଁ",
  firstPage: "ପ୍ରଥମ ପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ",
  article: {
    notFound: "ପ୍ରବନ୍ଧ ମିଳିଲା ନାହିଁ",
    updated: "ଅଦ୍ୟତନ: {date}",
    contents: "ଏହି ପ୍ରବନ୍ଧରେ",
    listen: "ଏହି ପ୍ରବନ୍ଧ ଶୁଣନ୍ତୁ",
    readNext: "ଏହା ପରେ ପଢ଼ନ୍ତୁ",
    moreIn: "{name} ଶ୍ରେଣୀର ଆହୁରି ପ୍ରବନ୍ଧ",
    allIn: "{name} ଶ୍ରେଣୀର ସମସ୍ତ ପ୍ରବନ୍ଧ",
    newsletterTitle: "ପରବର୍ତ୍ତୀ ସମାଚାର, ଆପଣଙ୍କ ଇନବକ୍ସରେ।",
    newsletterNote: "ତାରିଖ ଏବଂ ପ୍ରତିବେଦନ, ବର୍ଷକୁ କେବଳ କେତୋଟି ଚିଠି।"
  },
  feedsEyebrow: "ସମାଚାର ଅନୁସରଣ କରନ୍ତୁ",
  feedsTitle: "ଯେକୌଣସି ଫିଡ ରିଡର। କୌଣସି ଆକାଉଣ୍ଟ ଦରକାର ନାହିଁ।",
  rss: "RSS ଫିଡ",
  atom: "Atom ଫିଡ"
};
