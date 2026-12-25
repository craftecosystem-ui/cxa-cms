import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/craft/en";

export const te: Translation<typeof en> = {
  notFound: "హస్తకళ కనుగొనబడలేదు",
  eyebrow: "హస్తకళ రికార్డు",
  science: {
    name: "KalaVigyan",
    title: "{name} వెనుక ఉన్న శాస్త్రం",
    text: "దీనిని KalaVigyan వెబ్‌సైట్‌లో చదవండి."
  },
  record: {
    heading: "రికార్డు",
    family: "సమూహం",
    state: "రాష్ట్రం",
    place: "ప్రదేశం",
    technique: "పద్ధతి",
    lineage: "సంప్రదాయం",
    materials: "పదార్థాలు",
    firstRecorded: "మొదట నమోదైన కాలం",
    bce: "క్రీ.పూ. {year}"
  },
  lineageAbout: "సంప్రదాయం గురించి",
  restoration: {
    eyebrow: "పునరుద్ధరణ",
    title: "ముందు మరియు తర్వాత",
    before: "ముందు",
    after: "తర్వాత"
  },
  photographs: {
    eyebrow: "భాండాగారం నుండి",
    title: "ఛాయాచిత్రాలు",
    openImage: "ఛాయాచిత్రం {n}, మొత్తం {count} — తెరవండి",
    openImageDescribed: "ఛాయాచిత్రం {n}, మొత్తం {count} — తెరవండి: {text}",
    alt: "{name}, ఛాయాచిత్రం {n}"
  },
  films: {
    title: "ఫిల్మ్‌లు",
    filmOf: "ఫిల్మ్: {name}"
  },
  model: {
    eyebrow: "త్రిమితీయ రూపంలో",
    title: "మీ చేతుల్లో తిప్పి చూడగలిగే వస్తువు"
  },
  related: {
    eyebrow: "సంబంధితమైనవి",
    title: "ఇతర హస్తకళా సంప్రదాయాలు",
    explorer: "హస్తకళల అన్వేషణను తెరవండి"
  }
};
