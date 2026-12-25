import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const gu: Translation<typeof en> = {
  metaTitle: "લોકો",
  metaDescription:
    "Centre of Excellence ના અધ્યાપકો, વૈજ્ઞાનિકો, સંશોધકો, વિદ્યાર્થીઓ, કર્મચારીઓ, મુલાકાતીઓ અને પૂર્વ સભ્યો, તેમના સંશોધન રસના વિષયો અને પ્રકાશનો સાથે.",
  eyebrow: "નિર્દેશિકા",
  title: "લોકો",
  description:
    "કેન્દ્રના સંશોધકો, વિદ્યાર્થીઓ અને કર્મચારીઓ, અને એ પૂર્વ સભ્યો જેમણે અહીંનું કામ ઊભું કર્યું. નામથી શોધો, અથવા ભૂમિકા, વિભાગ કે સંશોધન રસના વિષય પ્રમાણે સૂચિ સીમિત કરો.",
  directory: {
    filterLabel: "નિર્દેશિકામાં ફિલ્ટર લગાવો",
    searchLabel: "નામ, ભૂમિકા, વિભાગ કે સંશોધન રસના વિષયથી લોકોને શોધો",
    searchPlaceholder: "લોકોને શોધો",
    role: "ભૂમિકા",
    allRoles: "બધી ભૂમિકાઓ",
    department: "વિભાગ",
    allDepartments: "બધા વિભાગો",
    interest: "સંશોધન રસનો વિષય",
    allInterests: "સંશોધન રસના બધા વિષયો",
    kindOption: "{label} ({count})",
    noneMatch: "કોઈ વ્યક્તિ મેળ ખાતી નથી",
    noneMatchFiltered: "આ ફિલ્ટર સાથે કોઈ વ્યક્તિ મેળ ખાતી નથી",
    matched: { one: "મેળ ખાતા: {total}માંથી {count}", other: "મેળ ખાતા: {total}માંથી {count}" },
    everyone: { one: "{count} વ્યક્તિ", other: "{count} લોકો" },
    clearAll: "બધાં ફિલ્ટર દૂર કરો",
    truncated:
      "આ નિર્દેશિકા એક સાથે વધુમાં વધુ {cap} પ્રોફાઇલ લોડ કરે છે. જે વ્યક્તિ અહીં દેખાતી નથી તેને શોધવા માટે શોધો અથવા ફિલ્ટર લગાવો.",
    truncatedOmitted: {
      one: "આ નિર્દેશિકા એક સાથે વધુમાં વધુ {cap} પ્રોફાઇલ લોડ કરે છે, તેથી વધુ {count} વ્યક્તિ અહીં સૂચિબદ્ધ નથી. જે વ્યક્તિ અહીં દેખાતી નથી તેને શોધવા માટે શોધો અથવા ફિલ્ટર લગાવો.",
      other:
        "આ નિર્દેશિકા એક સાથે વધુમાં વધુ {cap} પ્રોફાઇલ લોડ કરે છે, તેથી વધુ {count} લોકો અહીં સૂચિબદ્ધ નથી. જે વ્યક્તિ અહીં દેખાતી નથી તેને શોધવા માટે શોધો અથવા ફિલ્ટર લગાવો."
    },
    emptyFiltered: "આ ફિલ્ટર સાથે કોઈ વ્યક્તિ મેળ ખાતી નથી",
    emptyFilteredText: "ટૂંકો શબ્દ શોધી જુઓ, અથવા આખી નિર્દેશિકા જોવા માટે ફિલ્ટર દૂર કરો.",
    empty: "હજી સુધી કોઈ પ્રોફાઇલ પ્રકાશિત થઈ નથી",
    emptyText: "પ્રોફાઇલ પ્રકાશિત થતાં જ લોકો અહીં દેખાવા લાગે છે."
  },
  person: {
    notFound: "પ્રોફાઇલ મળી નથી",
    notFoundText: "આ પ્રોફાઇલ ઉપલબ્ધ નથી.",
    portrait: "{name} ની તસવીર",
    contacts: "{name} ના સંપર્ક અને પ્રોફાઇલ",
    email: "{name} ને ઈમેલ કરો",
    phone: "{name} ને ટેલિફોન કરો",
    website: "{name} ની વ્યક્તિગત સાઇટ",
    linkedin: "{name} ની LinkedIn પ્રોફાઇલ",
    scholar: "{name} ની Google Scholar પ્રોફાઇલ",
    orcid: "{name} નો ORCID અભિલેખ",
    github: "{name} ની GitHub પ્રોફાઇલ",
    biography: "જીવનપરિચય",
    interests: "સંશોધન રસના વિષયો",
    publications: "પ્રકાશનો",
    publicationsCount: {
      one: "{count} પ્રકાશન, જેના લેખકોમાં {name} છે.",
      other: "{count} પ્રકાશનો, જેમના લેખકોમાં {name} છે."
    },
    publicationsAll: { one: "પ્રકાશનોની સૂચિમાં એકમાત્ર નોંધ", other: "પ્રકાશનોની સૂચિમાં બધાં {count}" },
    publicationsShown: "આ સૂચિમાં {count}માંથી સૌથી તાજેતરનાં {shown} દર્શાવેલ છે.",
    publicationsEvery: "{name} નાં બધાં પ્રકાશનો જુઓ",
    view: "જુઓ",
    viewFor: "પ્રકાશન: {title}",
    projects: "પરિયોજનાઓ",
    projectsCount: {
      one: "{count} પરિયોજના, જેમાં {name} કાર્યરત છે.",
      other: "{count} પરિયોજનાઓ, જેમાં {name} કાર્યરત છે."
    },
    projectsShown: "{count} પરિયોજનાઓમાંથી {shown} અહીં દર્શાવેલ છે.",
    projectsEvery: "બધી પરિયોજનાઓ જુઓ",
    talks: "વ્યાખ્યાનો અને કાર્યક્રમો",
    talksText: "જે કાર્યક્રમોમાં {name} નું વ્યાખ્યાન હતું.",
    talksShown: "{count} કાર્યક્રમોમાંથી સૌથી તાજેતરના {shown} અહીં દર્શાવેલ છે."
  }
};
