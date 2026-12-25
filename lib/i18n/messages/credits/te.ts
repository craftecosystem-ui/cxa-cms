import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/credits/en";

export const te: Translation<typeof en> = {
  metaTitle: "ఛాయాచిత్ర సౌజన్యం",
  metaDescription:
    "ఈ వెబ్‌సైట్‌లో ఉపయోగించిన ప్రతి ఛాయాచిత్రం — దాని ఛాయాగ్రాహకులు, దానికి వర్తించే లైసెన్సు, అసలు చిత్రానికి లింక్‌తో సహా.",
  crumb: "ఛాయాచిత్ర సౌజన్యం",
  eyebrow: "మూలాలు",
  title: "ఛాయాచిత్ర సౌజన్యం",
  deck: "ప్రతి ఛాయాచిత్రం, దాని ఛాయాగ్రాహకులు, దాని లైసెన్సు.",
  facts: {
    credited: "సౌజన్యం పేర్కొన్న ఛాయాచిత్రాలు",
    attribution: "పేరు పేర్కొనడం అవసరమైనవి",
    free: "షరతులు లేనివి",
    licences: "లైసెన్సు రకాలు"
  },
  attribution: {
    badge: "పేరు పేర్కొనడం తప్పనిసరి",
    text:
      "CC BY మరియు BY-SA. ఛాయాగ్రాహకుల పేరును, లైసెన్సును పేర్కొని, ఆ లైసెన్సుకు లింక్ ఇవ్వండి. BY-SA రచనలను అదే లైసెన్సు కింద షేర్ చేయాలి."
  },
  free: {
    badge: "షరతులు లేవు",
    text:
      "పబ్లిక్ డొమైన్ మరియు CC0. ఏదీ తప్పనిసరి కాదు; కానీ సౌజన్యం పేర్కొంటే అసలు చిత్రాన్ని ఇతరులు కనుగొనడానికి వీలవుతుంది."
  },
  photograph: "ఛాయాచిత్రం: {author}",
  noAuthor: "ఛాయాగ్రాహకుల పేరు నమోదు కాలేదు",
  licence: "లైసెన్సు: {licence}",
  original: "Wikimedia Commons వెబ్‌సైట్‌లోని అసలు చిత్రం: {title}",
  originalElsewhere: "అసలు చిత్రం: {title}",
  opensInNewTab: "(కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది)"
};
