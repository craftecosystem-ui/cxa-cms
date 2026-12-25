import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const sa: Translation<typeof en> = {
  metaTitle: "जनाः",
  metaDescription:
    "Centre of Excellence इत्यस्य प्राध्यापकाः, वैज्ञानिकाः, अनुसन्धातारः, छात्राः, कर्मचारिणः, अतिथयः, पूर्वसदस्याः च, तेषाम् अनुसन्धान-रुचिभिः प्रकाशनैः च सह।",
  eyebrow: "निर्देशिका",
  title: "जनाः",
  description:
    "केन्द्रस्य अनुसन्धातारः, छात्राः, कर्मचारिणः च, अत्रत्यं कार्यं ये निर्मितवन्तः ते पूर्वसदस्याः च। नाम्ना अन्विष्यतु, अथवा भूमिकां, विभागम्, अनुसन्धान-रुचिं वा अनुसृत्य सूचीं सीमितां करोतु।",
  directory: {
    filterLabel: "निर्देशिकायां फिल्टरस्य प्रयोगं करोतु",
    searchLabel: "नाम्ना, भूमिकया, विभागेन, अनुसन्धान-रुच्या वा जनान् अन्विष्यतु",
    searchPlaceholder: "जनान् अन्विष्यतु",
    role: "भूमिका",
    allRoles: "सर्वाः भूमिकाः",
    department: "विभागः",
    allDepartments: "सर्वे विभागाः",
    interest: "अनुसन्धान-रुचिः",
    allInterests: "सर्वाः अनुसन्धान-रुचयः",
    kindOption: "{label} ({count})",
    noneMatch: "कोऽपि अनुरूपः नास्ति",
    noneMatchFiltered: "एतैः फिल्टरैः कोऽपि अनुरूपः नास्ति",
    matched: { one: "अनुरूपाः — {total} मध्ये {count}", other: "अनुरूपाः — {total} मध्ये {count}" },
    everyone: { one: "व्यक्ति-सङ्ख्या: {count}", other: "व्यक्ति-सङ्ख्या: {count}" },
    clearAll: "सर्वान् फिल्टरान् अपाकरोतु",
    truncated:
      "इयं निर्देशिका एकवारम् अधिकतमं {cap} परिचयान् सज्जीकरोति। सूच्याम् अदृष्टं जनं प्राप्तुम् अन्विष्यतु फिल्टरस्य प्रयोगं वा करोतु।",
    truncatedOmitted: {
      one: "इयं निर्देशिका एकवारम् अधिकतमं {cap} परिचयान् सज्जीकरोति, अतः अपरः जनः अत्र सूच्यां नास्ति (सङ्ख्या: {count})। सूच्याम् अदृष्टं जनं प्राप्तुम् अन्विष्यतु फिल्टरस्य प्रयोगं वा करोतु।",
      other:
        "इयं निर्देशिका एकवारम् अधिकतमं {cap} परिचयान् सज्जीकरोति, अतः अपरे जनाः अत्र सूच्यां न सन्ति (सङ्ख्या: {count})। सूच्याम् अदृष्टं जनं प्राप्तुम् अन्विष्यतु फिल्टरस्य प्रयोगं वा करोतु।"
    },
    emptyFiltered: "एतैः फिल्टरैः कोऽपि अनुरूपः नास्ति",
    emptyFilteredText: "लघुतरेण शब्देन अन्विष्यतु, अथवा सम्पूर्णां निर्देशिकां द्रष्टुं फिल्टरान् अपाकरोतु।",
    empty: "अद्यापि कोऽपि परिचयः न प्रकाशितः",
    emptyText: "परिचये प्रकाशिते एव जनाः अत्र दृश्यन्ते।"
  },
  person: {
    notFound: "परिचयः न लब्धः",
    notFoundText: "अयं परिचयः न उपलभ्यते।",
    portrait: "छायाचित्रम्: {name}",
    contacts: "{name} — सम्पर्कः परिचयाः च",
    email: "ई-पत्रं प्रेषयतु: {name}",
    phone: "दूरभाषं करोतु: {name}",
    website: "वैयक्तिकं जालस्थानम्: {name}",
    linkedin: "LinkedIn परिचयः: {name}",
    scholar: "Google Scholar परिचयः: {name}",
    orcid: "ORCID अभिलेखः: {name}",
    github: "GitHub परिचयः: {name}",
    biography: "जीवनवृत्तम्",
    interests: "अनुसन्धान-रुचयः",
    publications: "प्रकाशनानि",
    publicationsCount: {
      one: "{name} लेखकरूपेण — प्रकाशन-सङ्ख्या: {count}।",
      other: "{name} लेखकरूपेण — प्रकाशन-सङ्ख्या: {count}।"
    },
    publicationsAll: { one: "प्रकाशन-सूच्याम् एकमात्रा प्रविष्टिः", other: "प्रकाशन-सूच्यां सर्वाणि ({count})" },
    publicationsShown: "अस्यां सूच्यां {count} मध्ये नवीनतमानि {shown} दर्शितानि।",
    publicationsEvery: "{name} — सर्वाणि प्रकाशनानि पश्यतु",
    view: "पश्यतु",
    viewFor: "— प्रकाशनम्: {title}",
    projects: "परियोजनाः",
    projectsCount: {
      one: "{name} यासु कार्यं करोति, तासां परियोजनानां सङ्ख्या: {count}।",
      other: "{name} यासु कार्यं करोति, तासां परियोजनानां सङ्ख्या: {count}।"
    },
    projectsShown: "परियोजनाः — {count} मध्ये दर्शित-सङ्ख्या: {shown}।",
    projectsEvery: "सर्वाः परियोजनाः पश्यतु",
    talks: "व्याख्यानानि सहभागाः च",
    talksText: "कार्यक्रमाः, येषु {name} भाषणम् अकरोत्।",
    talksShown: "सहभागाः — {count} मध्ये नवीनतमाः {shown} दर्शिताः।"
  }
};
