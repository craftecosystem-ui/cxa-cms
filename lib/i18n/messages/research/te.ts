import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const te: Translation<typeof en> = {
  metaTitle: "పరిశోధన రంగాలు",
  metaDescription:
    "కేంద్రం పని చేసే రంగాలు, ఒక్కో రంగంలో జరుగుతున్న ప్రాజెక్టులు, వాటన్నిటిలో పని చేసే వ్యక్తులు.",
  crumb: "పరిశోధన",
  eyebrow: "పరిశోధన",
  title: "పరిశోధన రంగాలు",
  noun: { singular: "పరిశోధన రంగం", plural: "పరిశోధన రంగాలు" },
  emptyTitle: "చూపించడానికి పరిశోధన రంగాలు లేవు",
  emptyText: "ప్రస్తుతం చూపించడానికి పరిశోధన రంగాలు లేవు.",
  projectCount: { one: "{count} ప్రాజెక్టు", other: "{count} ప్రాజెక్టులు" },
  publicationCount: { one: "{count} ప్రచురణ", other: "{count} ప్రచురణలు" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "ప్రాజెక్టులు",
    publications: "ప్రచురణలు",
    explore: "ఈ రంగాన్ని అన్వేషించండి"
  },
  index: {
    titleThree: "ప్రతి హస్తకళను అర్థం చేసుకోవడానికి మూడు మార్గాలు.",
    deck: "ప్రతి రంగం తనదైన ప్రాజెక్టులు, ప్రచురణలు, వ్యక్తులను ఒకచోటికి చేరుస్తుంది.",
    area: "రంగం {number}",
    projects: { one: "ప్రాజెక్టు", other: "ప్రాజెక్టులు" },
    publications: { one: "ప్రచురణ", other: "ప్రచురణలు" },
    projectsLabel: { one: "ఈ రంగంలో {count} ప్రాజెక్టు", other: "ఈ రంగంలో {count} ప్రాజెక్టులు" },
    publicationsLabel: { one: "ఈ రంగంలో {count} ప్రచురణ", other: "ఈ రంగంలో {count} ప్రచురణలు" },
    scienceName: "KalaVigyan",
    scienceTitle: "హస్తకళ వెనుక ఉన్న శాస్త్రం",
    scienceText: "ప్రతి పదార్థం ఏమి చేస్తుందో, ఎందుకో KalaVigyan వెబ్‌సైట్‌లో చదవండి."
  },
  area: {
    notFound: "పరిశోధన రంగం కనుగొనబడలేదు",
    eyebrow: "పరిశోధన రంగం {number}",
    atAGlance: "ఒక్క చూపులో",
    scienceTitle: "దాబు అద్దకం వెనుక ఉన్న శాస్త్రం",
    scienceText: "దాబు నమోదును KalaVigyan వెబ్‌సైట్‌లో చదవండి.",
    peopleEyebrow: "వ్యక్తులు",
    peopleTitle: "ఈ రంగంలో పని చేసే వ్యక్తులు",
    peopleMore: "ఈ రంగంలోని ప్రతి ప్రాజెక్టు పేజీలో దాని పూర్తి బృందం ఉంటుంది.",
    othersEyebrow: "పరిశోధన",
    othersTwo: "ఇతర రెండు రంగాలు",
    othersTitle: "ఇతర పరిశోధన రంగాలు",
    allAreas: "అన్ని పరిశోధన రంగాలు"
  }
};
