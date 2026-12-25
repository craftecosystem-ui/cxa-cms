import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const hi: Translation<typeof en> = {
  metaTitle: "लोग",
  metaDescription:
    "Centre of Excellence के संकाय सदस्य, वैज्ञानिक, शोधकर्ता, विद्यार्थी, कर्मचारी, अतिथि और पूर्व सदस्य, उनकी अनुसंधान रुचियों और प्रकाशनों के साथ।",
  eyebrow: "निर्देशिका",
  title: "लोग",
  description:
    "केंद्र के शोधकर्ता, विद्यार्थी और कर्मचारी, और वे पूर्व सदस्य जिन्होंने यहाँ का काम खड़ा किया। नाम से खोजें, या भूमिका, विभाग अथवा अनुसंधान रुचि के अनुसार सूची छोटी करें।",
  directory: {
    filterLabel: "निर्देशिका छाँटें",
    searchLabel: "नाम, भूमिका, विभाग या अनुसंधान रुचि से लोगों को खोजें",
    searchPlaceholder: "लोगों को खोजें",
    role: "भूमिका",
    allRoles: "सभी भूमिकाएँ",
    department: "विभाग",
    allDepartments: "सभी विभाग",
    interest: "अनुसंधान रुचि",
    allInterests: "सभी अनुसंधान रुचियाँ",
    kindOption: "{label} ({count})",
    noneMatch: "कोई व्यक्ति मेल नहीं खाता",
    noneMatchFiltered: "इन फ़िल्टरों से कोई व्यक्ति मेल नहीं खाता",
    matched: { one: "मेल खाने वाले: {total} में से {count}", other: "मेल खाने वाले: {total} में से {count}" },
    everyone: { one: "{count} व्यक्ति", other: "{count} लोग" },
    clearAll: "सभी फ़िल्टर हटाएँ",
    truncated:
      "यह निर्देशिका एक बार में अधिकतम {cap} प्रोफ़ाइल लोड करती है। जो व्यक्ति यहाँ नहीं दिख रहा, उसे खोजने के लिए खोजें या फ़िल्टर लगाएँ।",
    truncatedOmitted: {
      one: "यह निर्देशिका एक बार में अधिकतम {cap} प्रोफ़ाइल लोड करती है, इसलिए {count} और व्यक्ति यहाँ सूचीबद्ध नहीं है। जो व्यक्ति यहाँ नहीं दिख रहा, उसे खोजने के लिए खोजें या फ़िल्टर लगाएँ।",
      other:
        "यह निर्देशिका एक बार में अधिकतम {cap} प्रोफ़ाइल लोड करती है, इसलिए {count} और लोग यहाँ सूचीबद्ध नहीं हैं। जो व्यक्ति यहाँ नहीं दिख रहा, उसे खोजने के लिए खोजें या फ़िल्टर लगाएँ।"
    },
    emptyFiltered: "इन फ़िल्टरों से कोई व्यक्ति मेल नहीं खाता",
    emptyFilteredText: "छोटा शब्द खोजकर देखें, या पूरी निर्देशिका देखने के लिए फ़िल्टर हटाएँ।",
    empty: "अभी तक कोई प्रोफ़ाइल प्रकाशित नहीं हुई है",
    emptyText: "प्रोफ़ाइल प्रकाशित होते ही लोग यहाँ दिखाई देने लगते हैं।"
  },
  person: {
    notFound: "प्रोफ़ाइल नहीं मिली",
    notFoundText: "यह प्रोफ़ाइल उपलब्ध नहीं है।",
    portrait: "{name} का चित्र",
    contacts: "{name}: संपर्क और प्रोफ़ाइल",
    email: "{name} को ईमेल करें",
    phone: "{name} को फ़ोन करें",
    website: "{name} की निजी साइट",
    linkedin: "{name} की LinkedIn प्रोफ़ाइल",
    scholar: "{name} की Google Scholar प्रोफ़ाइल",
    orcid: "{name} का ORCID अभिलेख",
    github: "{name} की GitHub प्रोफ़ाइल",
    biography: "परिचय",
    interests: "अनुसंधान रुचियाँ",
    publications: "प्रकाशन",
    publicationsCount: {
      one: "{count} प्रकाशन, जिसके लेखकों में {name} हैं।",
      other: "{count} प्रकाशन, जिनके लेखकों में {name} हैं।"
    },
    publicationsAll: { one: "प्रकाशन सूची में एकमात्र प्रविष्टि", other: "प्रकाशन सूची में सभी {count}" },
    publicationsShown: "इस सूची में {count} में से सबसे हाल के {shown} हैं।",
    publicationsEvery: "{name} के सभी प्रकाशन देखें",
    view: "देखें",
    viewFor: "प्रकाशन: {title}",
    projects: "परियोजनाएँ",
    projectsCount: {
      one: "{count} परियोजना, जिस पर {name} कार्यरत हैं।",
      other: "{count} परियोजनाएँ, जिन पर {name} कार्यरत हैं।"
    },
    projectsShown: "यहाँ {count} परियोजनाओं में से {shown} हैं।",
    projectsEvery: "सभी परियोजनाएँ देखें",
    talks: "व्याख्यान और कार्यक्रम",
    talksText: "वे कार्यक्रम, जिनमें {name} ने व्याख्यान दिया।",
    talksShown: "{count} कार्यक्रमों में से सबसे हाल के {shown} दिखाए जा रहे हैं।"
  }
};
