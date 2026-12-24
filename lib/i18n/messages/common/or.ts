import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/common/en";

export const or: Translation<typeof en> = {
  home: "ମୁଖ୍ୟ ପୃଷ୍ଠା",
  opensInNewTab: "(ନୂଆ ଟ୍ୟାବରେ ଖୋଲେ)",
  skipToContent: "ମୁଖ୍ୟ ବିଷୟକୁ ଯାଆନ୍ତୁ",
  languagePicker: {
    title: "ଭାଷା",
    find: "ଭାଷା ଖୋଜନ୍ତୁ",
    hint: "ଭାଷାର ନାମ ଇଂରାଜୀରେ କିମ୍ବା ତାହାର ନିଜ ଲିପିରେ ଲେଖନ୍ତୁ।",
    found: "{total}ଟି ଭାଷା ମଧ୍ୟରୁ {count}ଟି",
    count: { one: "{count}ଟି ଭାଷା", other: "{count}ଟି ଭାଷା" },
    noMatches: "କୌଣସି ମେଳ ମିଳିଲା ନାହିଁ",
    noLanguageMatches: "“{query}” ସହିତ ମେଳ ଖାଉଥିବା କୌଣସି ଭାଷା ମିଳିଲା ନାହିଁ।",
    showAll: "ସମସ୍ତ {count}ଟି ଦେଖାନ୍ତୁ",
    list: "ଭାଷାଗୁଡ଼ିକ",
    untranslated: "ଯେଉଁ ପୃଷ୍ଠାଗୁଡ଼ିକର ଅନୁବାଦ ଏପର୍ଯ୍ୟନ୍ତ ହୋଇନାହିଁ, ସେଗୁଡ଼ିକ ଇଂରାଜୀରେ ହିଁ ରହେ।"
  },
  inEnglish: {
    some: "ଏହି ପୃଷ୍ଠାର କିଛି ପାଠ ଇଂରାଜୀରେ ଅଛି।",
    all: "ଏହି ପୃଷ୍ଠାର ପାଠ ଇଂରାଜୀରେ ଅଛି।"
  }
};
