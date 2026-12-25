import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const mai: Translation<typeof en> = {
  metaTitle: "लोक",
  metaDescription:
    "Centre of Excellence क संकाय सदस्य, वैज्ञानिक, शोधकर्ता, विद्यार्थी, कर्मचारी, अतिथि आ पूर्व सदस्य, हुनक अनुसंधान रुचि आ प्रकाशनक संग।",
  eyebrow: "निर्देशिका",
  title: "लोक",
  description:
    "केंद्रक शोधकर्ता, विद्यार्थी आ कर्मचारी, आ ओ पूर्व सदस्य जे एतुका काज ठाढ़ कएलनि। नामसँ ताकू, वा भूमिका, विभाग अथवा अनुसंधान रुचिक अनुसार सूची छोट करू।",
  directory: {
    filterLabel: "निर्देशिका छाँटू",
    searchLabel: "नाम, भूमिका, विभाग वा अनुसंधान रुचिसँ लोककेँ ताकू",
    searchPlaceholder: "लोककेँ ताकू",
    role: "भूमिका",
    allRoles: "सभ भूमिका",
    department: "विभाग",
    allDepartments: "सभ विभाग",
    interest: "अनुसंधान रुचि",
    allInterests: "सभ अनुसंधान रुचि",
    kindOption: "{label} ({count})",
    noneMatch: "कोनो व्यक्ति मेल नहि खाइत छथि",
    noneMatchFiltered: "एहि फिल्टर सभसँ कोनो व्यक्ति मेल नहि खाइत छथि",
    matched: { one: "मेल खाएवला: {total}मेसँ {count}", other: "मेल खाएवला: {total}मेसँ {count}" },
    everyone: { one: "{count} व्यक्ति", other: "{count} लोक" },
    clearAll: "सभ फिल्टर हटाउ",
    truncated:
      "ई निर्देशिका एक बेरमे अधिकतम {cap} प्रोफाइल लोड करैत अछि। जे व्यक्ति एतय नहि देखाइ दऽ रहल छथि, हुनका तकबाक लेल खोज करू वा फिल्टर लगाउ।",
    truncatedOmitted: {
      one: "ई निर्देशिका एक बेरमे अधिकतम {cap} प्रोफाइल लोड करैत अछि, तेँ {count} आओर व्यक्ति एतय सूचीबद्ध नहि छथि। जे व्यक्ति एतय नहि देखाइ दऽ रहल छथि, हुनका तकबाक लेल खोज करू वा फिल्टर लगाउ।",
      other:
        "ई निर्देशिका एक बेरमे अधिकतम {cap} प्रोफाइल लोड करैत अछि, तेँ {count} आओर लोक एतय सूचीबद्ध नहि छथि। जे व्यक्ति एतय नहि देखाइ दऽ रहल छथि, हुनका तकबाक लेल खोज करू वा फिल्टर लगाउ।"
    },
    emptyFiltered: "एहि फिल्टर सभसँ कोनो व्यक्ति मेल नहि खाइत छथि",
    emptyFilteredText: "छोट शब्द ताकि कऽ देखू, वा पूरा निर्देशिका देखबाक लेल फिल्टर हटाउ।",
    empty: "एखन धरि कोनो प्रोफाइल प्रकाशित नहि भेल अछि",
    emptyText: "प्रोफाइल प्रकाशित होइते लोक एतय देखाइ देबऽ लगैत छथि।"
  },
  person: {
    notFound: "प्रोफाइल नहि भेटल",
    notFoundText: "ई प्रोफाइल उपलब्ध नहि अछि।",
    portrait: "{name} क चित्र",
    contacts: "{name}: संपर्क आ प्रोफाइल",
    email: "{name} केँ ईमेल करू",
    phone: "{name} केँ फोन करू",
    website: "{name} क निजी वेबसाइट",
    linkedin: "{name} क LinkedIn प्रोफाइल",
    scholar: "{name} क Google Scholar प्रोफाइल",
    orcid: "{name} क ORCID अभिलेख",
    github: "{name} क GitHub प्रोफाइल",
    biography: "जीवनी",
    interests: "अनुसंधान रुचि",
    publications: "प्रकाशन",
    publicationsCount: {
      one: "{count} प्रकाशन, जाहिमे {name} लेखक छथि।",
      other: "{count} प्रकाशन, जाहिमे {name} लेखक छथि।"
    },
    publicationsAll: { one: "प्रकाशनक सूचीमे एकमात्र प्रविष्टि", other: "प्रकाशनक सूचीमे सभ {count}" },
    publicationsShown: "एहि सूचीमे {count}मेसँ सभसँ नव {shown} अछि।",
    publicationsEvery: "{name} क सभ प्रकाशन देखू",
    view: "देखू",
    viewFor: "प्रकाशन: {title}",
    projects: "परियोजना सभ",
    projectsCount: {
      one: "{count} परियोजना, जाहि पर {name} काज करैत छथि।",
      other: "{count} परियोजना, जाहि पर {name} काज करैत छथि।"
    },
    projectsShown: "एतय {count} परियोजनामेसँ {shown} अछि।",
    projectsEvery: "सभ परियोजना देखू",
    talks: "भाषण आ कार्यक्रम",
    talksText: "ओ कार्यक्रम, जाहिमे {name} भाषण देलनि।",
    talksShown: "{count} कार्यक्रममेसँ सभसँ नव {shown} देखाओल जा रहल अछि।"
  }
};
