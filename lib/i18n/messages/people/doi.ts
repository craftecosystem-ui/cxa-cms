import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const doi: Translation<typeof en> = {
  metaTitle: "लोक",
  metaDescription:
    "Centre of Excellence दे अध्यापक, वैज्ञानिक, शोधकर्ता, विद्यार्थी, अमला, मेहमान ते पराने सदस्य, उंदियां शोध रुचियां ते प्रकाशनें समेत।",
  eyebrow: "डायरेक्टरी",
  title: "लोक",
  description:
    "केंदर दे शोधकर्ता, विद्यार्थी ते अमला, ते ओह् पराने सदस्य जिनें इत्थै दा कम्म खड़ा कीता। नां कन्नै तोपो, जां भूमिका, विभाग जां शोध रुचि दे मताबक सूची छांटो।",
  directory: {
    filterLabel: "डायरेक्टरी छांटो",
    searchLabel: "नां, भूमिका, विभाग जां शोध रुचि कन्नै लोकें गी तोपो",
    searchPlaceholder: "लोकें गी तोपो",
    role: "भूमिका",
    allRoles: "सारियां भूमिकां",
    department: "विभाग",
    allDepartments: "सारे विभाग",
    interest: "शोध रुचि",
    allInterests: "सारियां शोध रुचियां",
    kindOption: "{label} ({count})",
    noneMatch: "कोई माह्नू मेल नेईं खंदा",
    noneMatchFiltered: "इनें फिल्टरें कन्नै कोई माह्नू मेल नेईं खंदा",
    matched: { one: "मेल खंदे: {total} चा {count}", other: "मेल खंदे: {total} चा {count}" },
    everyone: { one: "{count} माह्नू", other: "{count} लोक" },
    clearAll: "सारे फिल्टर हटाओ",
    truncated:
      "एह् डायरेक्टरी इक बारी च बद्ध शा बद्ध {cap} प्रोफाइल लोड करदी ऐ। जेह्ड़ा माह्नू इत्थै नेईं लब्भदा, उसी तोपने लेई तलाश करो जां फिल्टर लाओ।",
    truncatedOmitted: {
      one: "एह् डायरेक्टरी इक बारी च बद्ध शा बद्ध {cap} प्रोफाइल लोड करदी ऐ, इस लेई {count} होर माह्नू इत्थै सूचीबद्ध नेईं ऐ। जेह्ड़ा माह्नू इत्थै नेईं लब्भदा, उसी तोपने लेई तलाश करो जां फिल्टर लाओ।",
      other:
        "एह् डायरेक्टरी इक बारी च बद्ध शा बद्ध {cap} प्रोफाइल लोड करदी ऐ, इस लेई {count} होर लोक इत्थै सूचीबद्ध नेईं न। जेह्ड़ा माह्नू इत्थै नेईं लब्भदा, उसी तोपने लेई तलाश करो जां फिल्टर लाओ।"
    },
    emptyFiltered: "इनें फिल्टरें कन्नै कोई माह्नू मेल नेईं खंदा",
    emptyFilteredText: "छोटा शब्द तोपियै दिक्खो, जां पूरी डायरेक्टरी दिक्खने लेई फिल्टर हटाओ।",
    empty: "अजें तगर कोई प्रोफाइल प्रकाशत नेईं होआ",
    emptyText: "प्रोफाइल प्रकाशत होंदे गै लोक इत्थै नजर औन लगदे न।"
  },
  person: {
    notFound: "प्रोफाइल नेईं लब्भा",
    notFoundText: "एह् प्रोफाइल उपलब्ध नेईं ऐ।",
    portrait: "{name} दी फोटो",
    contacts: "{name}: राबता ते प्रोफाइल",
    email: "{name} गी ई-मेल करो",
    phone: "{name} गी फोन करो",
    website: "{name} दी निजी वैबसाइट",
    linkedin: "{name} दा LinkedIn प्रोफाइल",
    scholar: "{name} दा Google Scholar प्रोफाइल",
    orcid: "{name} दा ORCID रिकार्ड",
    github: "{name} दा GitHub प्रोफाइल",
    biography: "जीवन परिचे",
    interests: "शोध रुचियां",
    publications: "प्रकाशन",
    publicationsCount: {
      one: "{count} प्रकाशन, जिसदे लेखकें च {name} शामल न।",
      other: "{count} प्रकाशन, जिंदे लेखकें च {name} शामल न।"
    },
    publicationsAll: { one: "प्रकाशनें दी सूची च इक्कै प्रविश्टी", other: "प्रकाशनें दी सूची च सारे {count}" },
    publicationsShown: "इस सूची च {count} चा सब्भै शा नमें {shown} न।",
    publicationsEvery: "{name} दे सारे प्रकाशन दिक्खो",
    view: "दिक्खो",
    viewFor: "प्रकाशन: {title}",
    projects: "परियोजनां",
    projectsCount: {
      one: "{count} परियोजना, जिसदी टीम च {name} शामल न।",
      other: "{count} परियोजनां, जिंदी टीम च {name} शामल न।"
    },
    projectsShown: "इत्थै {count} परियोजनाएं चा {shown} न।",
    projectsEvery: "सारियां परियोजनां दिक्खो",
    talks: "भाशन ते कार्यक्रम",
    talksText: "ओह् कार्यक्रम, जिंदे च {name} नै भाशन दित्ता।",
    talksShown: "{count} कार्यक्रमें चा सब्भै शा नमें {shown} दस्से जा करदे न।"
  }
};
