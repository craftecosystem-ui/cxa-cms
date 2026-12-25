import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const mr: Translation<typeof en> = {
  metaTitle: "व्यक्ती",
  metaDescription:
    "Centre of Excellence चे प्राध्यापक, शास्त्रज्ञ, संशोधक, विद्यार्थी, कर्मचारी, अतिथी आणि माजी सदस्य, त्यांच्या संशोधन रुची आणि प्रकाशनांसह.",
  eyebrow: "निर्देशिका",
  title: "व्यक्ती",
  description:
    "केंद्रातील संशोधक, विद्यार्थी आणि कर्मचारी, आणि येथील काम उभे करणारे माजी सदस्य. नावाने शोधा, किंवा भूमिका, विभाग अथवा संशोधन रुचीनुसार यादी लहान करा.",
  directory: {
    filterLabel: "निर्देशिकेत फिल्टर लावा",
    searchLabel: "नाव, भूमिका, विभाग किंवा संशोधन रुचीनुसार व्यक्ती शोधा",
    searchPlaceholder: "व्यक्ती शोधा",
    role: "भूमिका",
    allRoles: "सर्व भूमिका",
    department: "विभाग",
    allDepartments: "सर्व विभाग",
    interest: "संशोधन रुची",
    allInterests: "सर्व संशोधन रुची",
    kindOption: "{label} ({count})",
    noneMatch: "कोणतीही व्यक्ती जुळत नाही",
    noneMatchFiltered: "या फिल्टरशी कोणतीही व्यक्ती जुळत नाही",
    matched: { one: "जुळणाऱ्या: {total} पैकी {count}", other: "जुळणाऱ्या: {total} पैकी {count}" },
    everyone: { one: "{count} व्यक्ती", other: "{count} व्यक्ती" },
    clearAll: "सर्व फिल्टर काढा",
    truncated:
      "ही निर्देशिका एका वेळी जास्तीत जास्त {cap} प्रोफाइल लोड करते. यादीत न दिसणारी व्यक्ती शोधण्यासाठी शोध घ्या किंवा फिल्टर लावा.",
    truncatedOmitted: {
      one: "ही निर्देशिका एका वेळी जास्तीत जास्त {cap} प्रोफाइल लोड करते, त्यामुळे आणखी {count} व्यक्ती येथे सूचीबद्ध नाही. यादीत न दिसणारी व्यक्ती शोधण्यासाठी शोध घ्या किंवा फिल्टर लावा.",
      other:
        "ही निर्देशिका एका वेळी जास्तीत जास्त {cap} प्रोफाइल लोड करते, त्यामुळे आणखी {count} व्यक्ती येथे सूचीबद्ध नाहीत. यादीत न दिसणारी व्यक्ती शोधण्यासाठी शोध घ्या किंवा फिल्टर लावा."
    },
    emptyFiltered: "या फिल्टरशी कोणतीही व्यक्ती जुळत नाही",
    emptyFilteredText: "लहान शब्द शोधून पाहा, किंवा संपूर्ण निर्देशिका पाहण्यासाठी फिल्टर काढा.",
    empty: "अद्याप कोणतेही प्रोफाइल प्रकाशित झालेले नाही",
    emptyText: "प्रोफाइल प्रकाशित होताच व्यक्ती येथे दिसू लागतात."
  },
  person: {
    notFound: "प्रोफाइल सापडले नाही",
    notFoundText: "हे प्रोफाइल उपलब्ध नाही.",
    portrait: "{name} यांचे छायाचित्र",
    contacts: "{name}: संपर्क आणि प्रोफाइल",
    email: "{name} यांना ईमेल करा",
    phone: "{name} यांना फोन करा",
    website: "{name} यांचे वैयक्तिक संकेतस्थळ",
    linkedin: "{name} यांचे LinkedIn प्रोफाइल",
    scholar: "{name} यांचे Google Scholar प्रोफाइल",
    orcid: "{name} यांची ORCID नोंद",
    github: "{name} यांचे GitHub प्रोफाइल",
    biography: "परिचय",
    interests: "संशोधन रुची",
    publications: "प्रकाशने",
    publicationsCount: {
      one: "{count} प्रकाशन, ज्याच्या लेखकांमध्ये {name} आहेत.",
      other: "{count} प्रकाशने, ज्यांच्या लेखकांमध्ये {name} आहेत."
    },
    publicationsAll: { one: "प्रकाशनांच्या यादीतील एकमेव नोंद", other: "प्रकाशनांच्या यादीत सर्व {count}" },
    publicationsShown: "या यादीत {count} पैकी सर्वांत अलीकडील {shown} आहेत.",
    publicationsEvery: "{name} यांची सर्व प्रकाशने पाहा",
    view: "पाहा",
    viewFor: "प्रकाशन: {title}",
    projects: "प्रकल्प",
    projectsCount: {
      one: "{count} प्रकल्प, ज्यावर {name} काम करतात.",
      other: "{count} प्रकल्प, ज्यांवर {name} काम करतात."
    },
    projectsShown: "{count} प्रकल्पांपैकी {shown} येथे आहेत.",
    projectsEvery: "सर्व प्रकल्प पाहा",
    talks: "व्याख्याने आणि कार्यक्रम",
    talksText: "{name} यांनी व्याख्यान दिलेले कार्यक्रम.",
    talksShown: "{count} कार्यक्रमांपैकी सर्वांत अलीकडील {shown} येथे आहेत."
  }
};
