import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const gu: Translation<typeof en> = {
  metaTitle: "સંશોધન ક્ષેત્રો",
  metaDescription:
    "કેન્દ્ર જે ક્ષેત્રોમાં કામ કરે છે, દરેક ક્ષેત્રમાં ચાલતી પરિયોજનાઓ, અને આ બધાં ક્ષેત્રોમાં કામ કરતા લોકો.",
  crumb: "સંશોધન",
  eyebrow: "સંશોધન",
  title: "સંશોધન ક્ષેત્રો",
  noun: { singular: "સંશોધન ક્ષેત્ર", plural: "સંશોધન ક્ષેત્રો" },
  emptyTitle: "બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી",
  emptyText: "અત્યારે બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી.",
  projectCount: { one: "{count} પરિયોજના", other: "{count} પરિયોજનાઓ" },
  publicationCount: { one: "{count} પ્રકાશન", other: "{count} પ્રકાશનો" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "પરિયોજનાઓ",
    publications: "પ્રકાશનો",
    explore: "આ ક્ષેત્ર જુઓ"
  },
  index: {
    titleThree: "દરેક હસ્તકલાને સમજવાની ત્રણ રીતો.",
    deck: "દરેક ક્ષેત્ર પોતાની પરિયોજનાઓ, પ્રકાશનો અને લોકોને એકસાથે લાવે છે.",
    area: "ક્ષેત્ર {number}",
    projects: { one: "પરિયોજના", other: "પરિયોજનાઓ" },
    publications: { one: "પ્રકાશન", other: "પ્રકાશનો" },
    projectsLabel: { one: "આ ક્ષેત્રમાં {count} પરિયોજના", other: "આ ક્ષેત્રમાં {count} પરિયોજનાઓ" },
    publicationsLabel: { one: "આ ક્ષેત્રમાં {count} પ્રકાશન", other: "આ ક્ષેત્રમાં {count} પ્રકાશનો" },
    scienceName: "KalaVigyan",
    scienceTitle: "હસ્તકલાનું વિજ્ઞાન",
    scienceText: "દરેક સામગ્રી શું કરે છે અને શા માટે, તે KalaVigyan પર વાંચો."
  },
  area: {
    notFound: "સંશોધન ક્ષેત્ર મળ્યું નથી",
    eyebrow: "સંશોધન ક્ષેત્ર {number}",
    atAGlance: "એક નજરે",
    scienceTitle: "દાબુ છાપકામનું વિજ્ઞાન",
    scienceText: "KalaVigyan પર દાબુની નોંધ વાંચો.",
    peopleEyebrow: "લોકો",
    peopleTitle: "આ ક્ષેત્રમાં કામ કરતા લોકો",
    peopleMore: "આ ક્ષેત્રની દરેક પરિયોજનાના પૃષ્ઠ પર તેની આખી ટીમ આપેલી છે.",
    othersEyebrow: "સંશોધન",
    othersTwo: "અન્ય બે ક્ષેત્રો",
    othersTitle: "અન્ય સંશોધન ક્ષેત્રો",
    allAreas: "બધાં સંશોધન ક્ષેત્રો"
  },
  network: {
    eyebrow: "લોકો અને પરિયોજનાઓ",
    title: "કોણ શેના પર કામ કરે છે",
    intro:
      "દરેક ચહેરો કેન્દ્રનો એક સભ્ય છે, અને જે દરેક પરિયોજના પર તે કામ કરે છે તેની સાથે દોરથી જોડાયેલો છે. બે ક્ષેત્રોની વચ્ચેના ચહેરા બંનેમાં કામ કરે છે, અને અધ્યાપકો તથા કેન્દ્રની ટીમ આખી આકૃતિની ફરતે વર્તુળ રચે છે.",
    introAreas:
      "દરેક ચહેરો કેન્દ્રનો એક સભ્ય છે, અને જે દરેક પરિયોજના કે ક્ષેત્રમાં તે કામ કરે છે તેની સાથે દોરથી જોડાયેલો છે. ક્ષેત્રોની વચ્ચેના ચહેરા તે બધાં ક્ષેત્રોમાં કામ કરે છે, અને કેન્દ્રની ટીમના બાકીના સભ્યો આખી આકૃતિની ફરતે વર્તુળ રચે છે.",
    label: "સંશોધન ક્ષેત્રો, તેમની પરિયોજનાઓ અને તેમના પર કામ કરતા લોકો",
    listLabel: "આ જ આકૃતિ, સૂચિ રૂપે",
    ringLabel: "અધ્યાપકો અને કેન્દ્રની ટીમ",
    ringLabelTeam: "કેન્દ્રની ટીમ",
    legendFaculty: "અધ્યાપકો",
    legendScholars: "સંશોધકો, શોધાર્થીઓ અને કર્મચારીઓ",
    legendProject: "પરિયોજના",
    legendCompleted: "પૂર્ણ પરિયોજના",
    hintPointer: "તે કોણ કે શું છે તે જોવા માટે કોઈ ચહેરા કે પરિયોજના પર પોઇન્ટર લઈ જાઓ.",
    hintTouch: "તે કોણ કે શું છે તે જોવા માટે કોઈ ચહેરા કે પરિયોજના પર ટેપ કરો.",
    hintKeys: "આકૃતિમાં આગળ વધવા માટે એરો કીનો ઉપયોગ કરો.",
    project: "પરિયોજના",
    completedIn: "પૂર્ણ · {area}",
    people: { one: "{count} વ્યક્તિ", other: "{count} લોકો" },
    withNames: "{names} સાથે",
    withMore: { one: "{names} અને બીજી {count} વ્યક્તિ સાથે", other: "{names} અને બીજા {count} લોકો સાથે" },
    separator: ", ",
    pair: "{name}: {detail}",
    viewProfile: "પ્રોફાઇલ જુઓ",
    viewProject: "પરિયોજના જુઓ",
    capped: "આ આકૃતિમાં પરિયોજનાઓનાં પહેલાં {count} સભ્યપદ દર્શાવેલ છે; દરેક ક્ષેત્રના પૃષ્ઠ પર બધા સૂચિબદ્ધ છે."
  }
};
