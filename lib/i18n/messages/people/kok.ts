import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const kok: Translation<typeof en> = {
  metaTitle: "मनशां",
  metaDescription:
    "Centre of Excellence चे प्राध्यापक, शास्त्रज्ञ, संशोधक, विद्यार्थी, कर्मचारी, अतिथी आनी आदले सदस्य, तांच्या संशोधनाच्या आवडी आनी प्रकाशनां सयत.",
  eyebrow: "निर्देशिका",
  title: "मनशां",
  description:
    "केंद्रांतले संशोधक, विद्यार्थी आनी कर्मचारी, आनी हांगाचें काम उबें केल्ले आदले सदस्य. नांवान सोदात, वा भूमिका, विभाग वा संशोधनाची आवड हांचे प्रमाण वळेरी ल्हान करात.",
  directory: {
    filterLabel: "निर्देशिकेक फिल्टर लायात",
    searchLabel: "नांव, भूमिका, विभाग वा संशोधनाची आवड हांचे वरवीं मनशां सोदात",
    searchPlaceholder: "मनशां सोदात",
    role: "भूमिका",
    allRoles: "सगळ्यो भूमिका",
    department: "विभाग",
    allDepartments: "सगळे विभाग",
    interest: "संशोधनाची आवड",
    allInterests: "संशोधनाच्यो सगळ्यो आवडी",
    kindOption: "{label} ({count})",
    noneMatch: "खंयचोच मनीस जुळना",
    noneMatchFiltered: "ह्या फिल्टरांक खंयचोच मनीस जुळना",
    matched: { one: "जुळपी: {total} पैकीं {count}", other: "जुळपी: {total} पैकीं {count}" },
    everyone: { one: "{count} मनीस", other: "{count} मनशां" },
    clearAll: "सगळे फिल्टर काडात",
    truncated:
      "ही निर्देशिका एका वेळार चडांत चड {cap} प्रोफायलां लोड करता. वळेरेंत दिसना तो मनीस सोदपाक सोद घेयात वा फिल्टर लायात.",
    truncatedOmitted: {
      one: "ही निर्देशिका एका वेळार चडांत चड {cap} प्रोफायलां लोड करता, देखून आनीक {count} मनीस हांगा वळेरेंत ना. वळेरेंत दिसना तो मनीस सोदपाक सोद घेयात वा फिल्टर लायात.",
      other:
        "ही निर्देशिका एका वेळार चडांत चड {cap} प्रोफायलां लोड करता, देखून आनीक {count} मनशां हांगा वळेरेंत नात. वळेरेंत दिसना तो मनीस सोदपाक सोद घेयात वा फिल्टर लायात."
    },
    emptyFiltered: "ह्या फिल्टरांक खंयचोच मनीस जुळना",
    emptyFilteredText: "ल्हान उतर सोदून पळयात, वा पुराय निर्देशिका पळोवपाक फिल्टर काडात.",
    empty: "अजून खंयचेंच प्रोफायल उजवाडायिल्लें ना",
    emptyText: "प्रोफायल उजवाडायल्या बरोबर मनशां हांगा दिसूंक लागतात."
  },
  person: {
    notFound: "प्रोफायल मेळ्ळें ना",
    notFoundText: "हें प्रोफायल उपलब्ध ना.",
    portrait: "{name} हांचें छायाचित्र",
    contacts: "{name} हांचो संपर्क आनी प्रोफायलां",
    email: "{name} हांकां ईमेल धाडात",
    phone: "{name} हांकां दूरध्वनी करात",
    website: "{name} हांचें वैयक्तीक संकेतथळ",
    linkedin: "{name} हांचें LinkedIn प्रोफायल",
    scholar: "{name} हांचें Google Scholar प्रोफायल",
    orcid: "{name} हांची ORCID नोंद",
    github: "{name} हांचें GitHub प्रोफायल",
    biography: "चरित्र",
    interests: "संशोधनाच्यो आवडी",
    publications: "प्रकाशनां",
    publicationsCount: {
      one: "{name} लेखक आशिल्लें {count} प्रकाशन.",
      other: "{name} लेखक आशिल्लीं {count} प्रकाशनां."
    },
    publicationsAll: { one: "प्रकाशनांच्या वळेरेंतली एकूच नोंद", other: "प्रकाशनांच्या वळेरेंत सगळीं {count}" },
    publicationsShown: "ही वळेरी {count} पैकीं सगळ्यांत नवीं {shown} दाखयता.",
    publicationsEvery: "{name} हांचीं सगळीं प्रकाशनां पळयात",
    view: "पळयात",
    viewFor: "— प्रकाशन: {title}",
    projects: "प्रकल्प",
    projectsCount: { one: "{count} प्रकल्पांत {name} हांचें काम.", other: "{count} प्रकल्पांनी {name} हांचें काम." },
    projectsShown: "{count} प्रकल्पां पैकीं {shown} दाखयतात.",
    projectsEvery: "सगळे प्रकल्प पळयात",
    talks: "भाशणां आनी सहभाग",
    talksText: "{name} हांणी भाशण केल्ले कार्यक्रम.",
    talksShown: "{count} सहभागां पैकीं सगळ्यांत नवे {shown} दाखयतात."
  }
};
