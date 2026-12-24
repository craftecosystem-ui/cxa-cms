import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/errors/en";

export const gu: Translation<typeof en> = {
  notFound: {
    eyebrow: "ભૂલ 404",
    title: "આ પૃષ્ઠ હવે અહીં નથી",
    body: "શક્ય છે કે આ સરનામું લખી લેવાયા પછી બદલાઈ ગયું હોય, અથવા તે સામગ્રી દૂર કરવામાં આવી હોય. શોધવાથી સામાન્ય રીતે તે મળી જાય છે — સામગ્રી લગભગ હંમેશાં બીજા સરનામે આ જ સાઇટ પર હોય છે.",
    search: "સાઇટમાં શોધો",
    home: "મુખપૃષ્ઠ પર જાઓ",
    placesHeading: "સૌથી વધુ લિંક થયેલાં પૃષ્ઠો",
    places: {
      research: "સંશોધન ક્ષેત્રો",
      projects: "પરિયોજનાઓ",
      publications: "પ્રકાશનો",
      people: "લોકો",
      craftExplorer: "હસ્તકલા અન્વેષણ",
      news: "સમાચાર",
      events: "કાર્યક્રમો",
      contact: "સંપર્ક"
    }
  },
  error: {
    eyebrow: "કંઈક ખોટું થયું",
    title: "આ પૃષ્ઠ લોડ થઈ શક્યું નથી",
    body: "ખામી અમારી બાજુએ છે, તમારી બાજુએ નહીં. ફરી પ્રયાસ કરવાથી ઘણી વાર પૃષ્ઠ ખૂલી જાય છે — આવી સમસ્યા સામાન્ય રીતે થોડી ક્ષણો પૂરતી હોય છે.",
    reference: "સંદર્ભ: {digest}",
    retry: "ફરી પ્રયાસ કરો",
    home: "મુખપૃષ્ઠ પર જાઓ"
  }
};
