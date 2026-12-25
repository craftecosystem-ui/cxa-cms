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
  },
  network: {
    eyebrow: "వ్యక్తులు మరియు ప్రాజెక్టులు",
    title: "ఎవరు దేనిపై పని చేస్తున్నారు",
    intro:
      "ప్రతి ముఖం కేంద్రంలోని సభ్యులలో ఒకరు; వారు పని చేసే ప్రతి ప్రాజెక్టుతో ఒక దారం ద్వారా అనుసంధానమై ఉంటారు. రెండు రంగాల మధ్య ఉన్న ముఖాలు రెండింటిలోనూ పని చేస్తారు; అధ్యాపకులు, కేంద్రం బృందం మొత్తం రేఖాచిత్రం చుట్టూ వలయంగా ఉంటారు.",
    label: "పరిశోధన రంగాలు, వాటి ప్రాజెక్టులు, వాటిలో పని చేసే వ్యక్తులు",
    listLabel: "ఇదే రేఖాచిత్రం, జాబితాగా",
    ringLabel: "అధ్యాపకులు మరియు కేంద్రం బృందం",
    legendFaculty: "అధ్యాపకులు",
    legendScholars: "పరిశోధకులు, పరిశోధక విద్యార్థులు, సిబ్బంది",
    legendProject: "ప్రాజెక్టు",
    legendCompleted: "పూర్తయిన ప్రాజెక్టు",
    hintPointer: "ఎవరో, ఏమిటో చూడటానికి ఏదైనా ముఖం లేదా ప్రాజెక్టుపై పాయింటర్‌ను ఉంచండి.",
    hintTouch: "ఎవరో, ఏమిటో చూడటానికి ఏదైనా ముఖం లేదా ప్రాజెక్టుపై ట్యాప్ చేయండి.",
    hintKeys: "రేఖాచిత్రంలో కదలడానికి బాణం కీలను ఉపయోగించండి.",
    project: "ప్రాజెక్టు",
    completedIn: "పూర్తయింది · {area}",
    people: { one: "{count} వ్యక్తి", other: "{count} మంది" },
    withNames: "పని చేసేవారు: {names}",
    withMore: { one: "పని చేసేవారు: {names}, మరో {count} వ్యక్తి", other: "పని చేసేవారు: {names}, మరో {count} మంది" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "ప్రొఫైల్ చూడండి",
    viewProject: "ప్రాజెక్టు చూడండి",
    capped: "రేఖాచిత్రం మొదటి {count} ప్రాజెక్టు సభ్యత్వాలను చూపిస్తుంది; ప్రతి రంగం పేజీలో అందరి వివరాలు ఉన్నాయి."
  }
};
