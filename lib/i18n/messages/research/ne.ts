import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ne: Translation<typeof en> = {
  metaTitle: "अनुसन्धान क्षेत्रहरू",
  metaDescription:
    "केन्द्रले काम गर्ने क्षेत्रहरू, हरेक क्षेत्रभित्र चलिरहेका परियोजनाहरू, र ती क्षेत्रहरूमा काम गर्ने व्यक्तिहरू।",
  crumb: "अनुसन्धान",
  eyebrow: "अनुसन्धान",
  title: "अनुसन्धान क्षेत्रहरू",
  noun: { singular: "अनुसन्धान क्षेत्र", plural: "अनुसन्धान क्षेत्रहरू" },
  emptyTitle: "देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन",
  emptyText: "हाल देखाउनका लागि कुनै अनुसन्धान क्षेत्र छैन।",
  projectCount: { one: "{count} परियोजना", other: "{count} परियोजना" },
  publicationCount: { one: "{count} प्रकाशन", other: "{count} प्रकाशन" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "परियोजनाहरू",
    publications: "प्रकाशनहरू",
    explore: "यो क्षेत्र हेर्नुहोस्"
  },
  index: {
    titleThree: "हरेक हस्तकला बुझ्ने तीन तरिका।",
    deck: "हरेक क्षेत्रले आफ्ना परियोजना, प्रकाशन र व्यक्तिहरूलाई एकै ठाउँमा ल्याउँछ।",
    area: "क्षेत्र {number}",
    projects: { one: "परियोजना", other: "परियोजना" },
    publications: { one: "प्रकाशन", other: "प्रकाशन" },
    projectsLabel: { one: "यस क्षेत्रमा {count} परियोजना", other: "यस क्षेत्रमा {count} परियोजना" },
    publicationsLabel: { one: "यस क्षेत्रमा {count} प्रकाशन", other: "यस क्षेत्रमा {count} प्रकाशन" },
    scienceName: "KalaVigyan",
    scienceTitle: "हस्तकलाको पछाडिको विज्ञान",
    scienceText: "हरेक सामग्रीले के गर्छ र किन, त्यो KalaVigyan मा पढ्नुहोस्।"
  },
  area: {
    notFound: "अनुसन्धान क्षेत्र भेटिएन",
    eyebrow: "अनुसन्धान क्षेत्र {number}",
    atAGlance: "एक नजरमा",
    scienceTitle: "दाबु छपाइको पछाडिको विज्ञान",
    scienceText: "KalaVigyan मा दाबुको प्रविष्टि पढ्नुहोस्।",
    peopleEyebrow: "व्यक्तिहरू",
    peopleTitle: "यस क्षेत्रमा काम गर्ने व्यक्तिहरू",
    peopleMore: "यस क्षेत्रको हरेक परियोजना पृष्ठमा त्यसको पूरा टोली दिइएको छ।",
    othersEyebrow: "अनुसन्धान",
    othersTwo: "अन्य दुई क्षेत्र",
    othersTitle: "अन्य अनुसन्धान क्षेत्रहरू",
    allAreas: "सबै अनुसन्धान क्षेत्रहरू"
  },
  network: {
    eyebrow: "व्यक्तिहरू र परियोजनाहरू",
    title: "कसले केमा काम गर्छ",
    intro:
      "हरेक अनुहार केन्द्रको एक सदस्य हो, जो आफूले काम गर्ने हरेक परियोजनासँग धागोले जोडिएको छ। दुई क्षेत्रबीचका अनुहारहरूले दुवै क्षेत्रमा काम गर्छन्, र शिक्षकहरू तथा केन्द्रको टोली पूरै रेखाचित्रको वरिपरि एउटा घेरामा छन्।",
    introAreas:
      "हरेक अनुहार केन्द्रको एक सदस्य हो, जो आफूले काम गर्ने हरेक परियोजना वा क्षेत्रसँग धागोले जोडिएको छ। क्षेत्रहरूबीचका अनुहारहरूले ती क्षेत्रहरूमा काम गर्छन्, र केन्द्रको बाँकी टोली पूरै रेखाचित्रको वरिपरि एउटा घेरामा छ।",
    label: "अनुसन्धान क्षेत्रहरू, तिनका परियोजनाहरू र तिनमा काम गर्ने व्यक्तिहरू",
    listLabel: "यही रेखाचित्र, सूचीका रूपमा",
    ringLabel: "शिक्षकहरू र केन्द्रको टोली",
    ringLabelTeam: "केन्द्रको टोली",
    legendFaculty: "शिक्षकहरू",
    legendScholars: "अनुसन्धानकर्ता, शोधार्थी र कर्मचारीहरू",
    legendProject: "परियोजना",
    legendCompleted: "सम्पन्न परियोजना",
    hintPointer: "त्यो को वा के हो भनेर हेर्न कुनै अनुहार वा परियोजनामाथि पोइन्टर लैजानुहोस्।",
    hintTouch: "त्यो को वा के हो भनेर हेर्न कुनै अनुहार वा परियोजनामा ट्याप गर्नुहोस्।",
    hintKeys: "रेखाचित्रभित्र घुम्न तीर कुञ्जीहरू प्रयोग गर्नुहोस्।",
    project: "परियोजना",
    completedIn: "सम्पन्न · {area}",
    people: { one: "{count} व्यक्ति", other: "{count} व्यक्ति" },
    withNames: "{names} सँग",
    withMore: { one: "{names} र थप {count} व्यक्तिसँग", other: "{names} र थप {count} व्यक्तिसँग" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "प्रोफाइल हेर्नुहोस्",
    viewProject: "परियोजना हेर्नुहोस्",
    capped: "रेखाचित्रले पहिलो {count} परियोजना-सदस्यता देखाउँछ; हरेक क्षेत्रको आफ्नै पृष्ठमा सबैजना सूचीबद्ध छन्।"
  }
};
