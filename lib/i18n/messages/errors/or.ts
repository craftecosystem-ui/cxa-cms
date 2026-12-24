import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const or: Translation<typeof en> = {
  notFound: {
    eyebrow: "ତ୍ରୁଟି 404",
    title: "ଏହି ପୃଷ୍ଠା ଆଉ ଏଠାରେ ନାହିଁ",
    body: "ଏହି ଠିକଣା ଲେଖାଯିବା ପରେ ହୁଏତ ବଦଳିଯାଇଛି, କିମ୍ବା ବିଷୟବସ୍ତୁଟି ହଟାଇ ଦିଆଯାଇଛି। ସନ୍ଧାନ କଲେ ସାଧାରଣତଃ ଏହା ମିଳିଯାଏ — ବିଷୟବସ୍ତୁ ପ୍ରାୟ ସବୁବେଳେ ଏହି ୱେବସାଇଟରେ ହିଁ ଅନ୍ୟ ଏକ ଠିକଣାରେ ଥାଏ।",
    search: "ୱେବସାଇଟରେ ସନ୍ଧାନ କରନ୍ତୁ",
    home: "ମୁଖ୍ୟ ପୃଷ୍ଠାକୁ ଯାଆନ୍ତୁ",
    placesHeading: "ସବୁଠାରୁ ଅଧିକ ଲିଙ୍କ କରାଯାଇଥିବା ପୃଷ୍ଠା",
    places: {
      research: "ଗବେଷଣା କ୍ଷେତ୍ର",
      projects: "ପ୍ରକଳ୍ପ",
      publications: "ପ୍ରକାଶନ",
      people: "ବ୍ୟକ୍ତିବର୍ଗ",
      craftExplorer: "କାରୁଶିଳ୍ପ ଅନ୍ୱେଷଣ",
      news: "ସମାଚାର",
      events: "କାର୍ଯ୍ୟକ୍ରମ",
      contact: "ଯୋଗାଯୋଗ"
    }
  },
  error: {
    eyebrow: "କିଛି ଭୁଲ୍ ହୋଇଗଲା",
    title: "ଏହି ପୃଷ୍ଠା ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ",
    body: "ତ୍ରୁଟିଟି ଆମ ପକ୍ଷରୁ, ଆପଣଙ୍କ ପକ୍ଷରୁ ନୁହେଁ। ପୁଣି ଚେଷ୍ଟା କଲେ ଅନେକ ସମୟରେ ପୃଷ୍ଠାଟି ଖୋଲିଯାଏ — ଏଭଳି ସମସ୍ୟା ସାଧାରଣତଃ କ୍ଷଣସ୍ଥାୟୀ।",
    reference: "ସନ୍ଦର୍ଭ: {digest}",
    retry: "ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ",
    home: "ମୁଖ୍ୟ ପୃଷ୍ଠାକୁ ଯାଆନ୍ତୁ"
  }
};
