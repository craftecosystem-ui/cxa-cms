import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const ne: Translation<typeof en> = {
  metaTitle: "व्यक्तिहरू",
  metaDescription:
    "Centre of Excellence का प्राध्यापक, वैज्ञानिक, अनुसन्धानकर्ता, विद्यार्थी, कर्मचारी, अतिथि र पूर्व सदस्यहरू, उनीहरूका अनुसन्धान रुचि र प्रकाशनसहित।",
  eyebrow: "निर्देशिका",
  title: "व्यक्तिहरू",
  description:
    "केन्द्रका अनुसन्धानकर्ता, विद्यार्थी र कर्मचारी, र यहाँको काम निर्माण गर्ने पूर्व सदस्यहरू। नामबाट खोज्नुहोस्, वा भूमिका, विभाग वा अनुसन्धान रुचिअनुसार सूची सीमित गर्नुहोस्।",
  directory: {
    filterLabel: "निर्देशिका फिल्टर गर्नुहोस्",
    searchLabel: "नाम, भूमिका, विभाग वा अनुसन्धान रुचिबाट व्यक्तिहरू खोज्नुहोस्",
    searchPlaceholder: "व्यक्तिहरू खोज्नुहोस्",
    role: "भूमिका",
    allRoles: "सबै भूमिका",
    department: "विभाग",
    allDepartments: "सबै विभाग",
    interest: "अनुसन्धान रुचि",
    allInterests: "सबै अनुसन्धान रुचि",
    kindOption: "{label} ({count})",
    noneMatch: "कोही पनि मेल खाँदैन",
    noneMatchFiltered: "यी फिल्टरसँग कोही पनि मेल खाँदैन",
    matched: { one: "मेल खाने: {total} मध्ये {count}", other: "मेल खाने: {total} मध्ये {count}" },
    everyone: { one: "{count} व्यक्ति", other: "{count} व्यक्ति" },
    clearAll: "सबै फिल्टर हटाउनुहोस्",
    truncated:
      "यो निर्देशिकाले एक पटकमा बढीमा {cap} प्रोफाइल लोड गर्छ। सूचीमा नदेखिएको व्यक्ति भेट्टाउन खोज्नुहोस् वा फिल्टर लगाउनुहोस्।",
    truncatedOmitted: {
      one: "यो निर्देशिकाले एक पटकमा बढीमा {cap} प्रोफाइल लोड गर्छ, त्यसैले थप {count} व्यक्ति यहाँ सूचीमा छैन। सूचीमा नदेखिएको व्यक्ति भेट्टाउन खोज्नुहोस् वा फिल्टर लगाउनुहोस्।",
      other:
        "यो निर्देशिकाले एक पटकमा बढीमा {cap} प्रोफाइल लोड गर्छ, त्यसैले थप {count} व्यक्ति यहाँ सूचीमा छैनन्। सूचीमा नदेखिएको व्यक्ति भेट्टाउन खोज्नुहोस् वा फिल्टर लगाउनुहोस्।"
    },
    emptyFiltered: "यी फिल्टरसँग कोही पनि मेल खाँदैन",
    emptyFilteredText: "छोटो शब्दबाट खोजेर हेर्नुहोस्, वा पूरा निर्देशिका हेर्न फिल्टर हटाउनुहोस्।",
    empty: "अहिलेसम्म कुनै प्रोफाइल प्रकाशित गरिएको छैन",
    emptyText: "प्रोफाइल प्रकाशित हुनेबित्तिकै व्यक्तिहरू यहाँ देखिन्छन्।"
  },
  person: {
    notFound: "प्रोफाइल भेटिएन",
    notFoundText: "यो प्रोफाइल उपलब्ध छैन।",
    portrait: "{name} को तस्बिर",
    contacts: "{name} को सम्पर्क र प्रोफाइलहरू",
    email: "{name} लाई इमेल पठाउनुहोस्",
    phone: "{name} लाई टेलिफोन गर्नुहोस्",
    website: "{name} को व्यक्तिगत वेबसाइट",
    linkedin: "{name} को LinkedIn प्रोफाइल",
    scholar: "{name} को Google Scholar प्रोफाइल",
    orcid: "{name} को ORCID अभिलेख",
    github: "{name} को GitHub प्रोफाइल",
    biography: "जीवनी",
    interests: "अनुसन्धान रुचिहरू",
    publications: "प्रकाशनहरू",
    publicationsCount: { one: "{name} लेखक रहेको {count} प्रकाशन।", other: "{name} लेखक रहेका {count} प्रकाशन।" },
    publicationsAll: { one: "प्रकाशनहरूको सूचीमा एक मात्र प्रविष्टि", other: "प्रकाशनहरूको सूचीमा सबै {count}" },
    publicationsShown: "यो सूचीमा {count} मध्ये सबैभन्दा पछिल्ला {shown} देखाइएका छन्।",
    publicationsEvery: "{name} का सबै प्रकाशन हेर्नुहोस्",
    view: "हेर्नुहोस्",
    viewFor: "— प्रकाशन: {title}",
    projects: "परियोजनाहरू",
    projectsCount: {
      one: "{name} ले काम गरिरहेको {count} परियोजना।",
      other: "{name} ले काम गरिरहेका {count} परियोजना।"
    },
    projectsShown: "{count} परियोजनामध्ये {shown} देखाइँदै।",
    projectsEvery: "सबै परियोजनाहरू हेर्नुहोस्",
    talks: "व्याख्यान र सहभागिता",
    talksText: "{name} वक्ता रहेका कार्यक्रमहरू।",
    talksShown: "{count} सहभागितामध्ये सबैभन्दा पछिल्ला {shown} देखाइँदै।"
  }
};
