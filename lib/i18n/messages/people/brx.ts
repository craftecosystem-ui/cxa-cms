import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const brx: Translation<typeof en> = {
  metaTitle: "सुबुंफोर",
  metaDescription:
    "Centre of Excellence नि फोरोंगिरि, बिगियानगिरि, बिजिरसंगिरि, फरायसा, मावफारिया, नायदिंगिरि आरो सिगांनि सोद्रोमाफोर, बिसोरनि बिजिरसंनायनि गोसो थानाय आयदा आरो दिहुन्नायफोरजों लोगोसे।",
  eyebrow: "फारिलाइ",
  title: "सुबुंफोर",
  description:
    "मिरुनि बिजिरसंगिरि, फरायसा आरो मावफारियाफोर, आरो बेयाव दंनायखौ बानायनाय सिगांनि सोद्रोमाफोर। मुंजों नागिर, एबा बिबान, बिफान एबा बिजिरसंनायनि गोसो थानाय आयदानि बादियै फारिखौ फिसा खालाम।",
  directory: {
    filterLabel: "फारिलाइखौ फिल्टार खालाम",
    searchLabel: "मुं, बिबान, बिफान एबा बिजिरसंनायनि गोसो थानाय आयदाजों सुबुंफोरखौ नागिर",
    searchPlaceholder: "सुबुंफोरखौ नागिर",
    role: "बिबान",
    allRoles: "गासै बिबान",
    department: "बिफान",
    allDepartments: "गासै बिफान",
    interest: "बिजिरसंनायनि गोसो थानाय आयदा",
    allInterests: "बिजिरसंनायनि गासै गोसो थानाय आयदा",
    kindOption: "{label} ({count})",
    noneMatch: "जेबो सुबुं गोरोबा",
    noneMatchFiltered: "बे फिल्टारफोरजों जेबो सुबुं गोरोबा",
    matched: { one: "गोरोबनाय: {total} नि गेजेरनिफ्राय {count}", other: "गोरोबनाय: {total} नि गेजेरनिफ्राय {count}" },
    everyone: { one: "{count} सुबुं", other: "{count} सुबुं" },
    clearAll: "गासै फिल्टार बोखार",
    truncated:
      "बे फारिलाइआ खेबसेयाव {cap} सिम प्रफाइलसो लोड खालामो। गैयि सोरबाखौ मोननो नागिर एबा फिल्टार खालाम।",
    truncatedOmitted: {
      one: "बे फारिलाइआ खेबसेयाव {cap} सिम प्रफाइलसो लोड खालामो, बेनिखायनो गुबुन {count} सुबुं बेयाव फारियाव गैया। गैयि सोरबाखौ मोननो नागिर एबा फिल्टार खालाम।",
      other:
        "बे फारिलाइआ खेबसेयाव {cap} सिम प्रफाइलसो लोड खालामो, बेनिखायनो गुबुन {count} सुबुं बेयाव फारियाव गैया। गैयि सोरबाखौ मोननो नागिर एबा फिल्टार खालाम।"
    },
    emptyFiltered: "बे फिल्टारफोरजों जेबो सुबुं गोरोबा",
    emptyFilteredText: "बांसिन फिसा नागिरनाय नाजा, एबा गासै फारिलाइखौ नायनो फिल्टारफोरखौ बोखार।",
    empty: "दाबो जेबो प्रफाइल दिहुनजायाखै",
    emptyText: "सुबुंफोरनि प्रफाइल दिहुनजानाय सोनाबनो बिसोरा बेयाव नुजाथियो।"
  },
  person: {
    notFound: "प्रफाइल मोनाखै",
    notFoundText: "बे प्रफाइलआ मोननो हाया।",
    portrait: "{name} नि सावगारि",
    contacts: "{name} नि फोनांजाब आरो प्रफाइलफोर",
    email: "{name} नो इमेइल हर",
    phone: "{name} खौ फोन खालाम",
    website: "{name} नि गावनि वेबसाइट",
    linkedin: "{name} नि LinkedIn प्रफाइल",
    scholar: "{name} नि Google Scholar प्रफाइल",
    orcid: "{name} नि ORCID रेबगान्थि",
    github: "{name} नि GitHub प्रफाइल",
    biography: "जिउ जारिमिन",
    interests: "बिजिरसंनायनि गोसो थानाय आयदाफोर",
    publications: "दिहुन्नायफोर",
    publicationsCount: {
      one: "{name} आ लिरगिरि महरै थानाय {count} दिहुन्नाय।",
      other: "{name} आ लिरगिरि महरै थानाय {count} दिहुन्नाय।"
    },
    publicationsAll: { one: "दिहुन्नायनि फारियाव मोनसेल’ रेबगान्थि", other: "दिहुन्नायनि फारियाव गासै {count}" },
    publicationsShown: "बे फारिआ {count} नि गेजेरनिफ्राय बयनिख्रुइबो गोदानसिन {shown} खौ दिन्थियो।",
    publicationsEvery: "{name} नि गासै दिहुन्नायखौ नाय",
    view: "नाय",
    viewFor: "— दिहुन्नाय: {title}",
    projects: "मावथांखिफोर",
    projectsCount: { one: "{name} आ हाबा मावनाय {count} मावथांखि।", other: "{name} आ हाबा मावनाय {count} मावथांखि।" },
    projectsShown: "{count} मावथांखिनि गेजेरनिफ्राय {shown} दिन्थिगासिनो दं।",
    projectsEvery: "गासै मावथांखिफोरखौ नाय",
    talks: "बिबुंथि आरो बाहागो लानायफोर",
    talksText: "{name} आ बिबुंथि लाखिनाय हाबाफारिफोर।",
    talksShown: "{count} बाहागो लानायनि गेजेरनिफ्राय बयनिख्रुइबो गोदानसिन {shown} दिन्थिगासिनो दं।"
  }
};
