import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

/**
 * The Centre's name in each language, as faithful a translation of the English as the language allows
 * (docs/ARCHITECTURE.md §8.8). `short` is "Centre of Excellence" and `rest` the words before it, which
 * say what the Centre is for: every one of these languages puts them first.
 *
 * The header is handed what it shows (`SiteBrand`), so this table is not in its bundle.
 */
export interface CentreName {
  full: string;
  short: string;
  rest: string;
}

export const ENGLISH_CENTRE_NAME = "Centre of Excellence for Unified AI-Enabled Craft Ecosystem Platform";

const NAMES: Readonly<Record<Exclude<Locale, typeof DEFAULT_LOCALE>, CentreName>> = {
  hi: {
    full: "शिल्प पारिस्थितिकी तंत्र के एकीकृत, एआई-सक्षम प्लेटफ़ॉर्म के लिए उत्कृष्टता केंद्र",
    short: "उत्कृष्टता केंद्र",
    rest: "शिल्प पारिस्थितिकी तंत्र के एकीकृत, एआई-सक्षम प्लेटफ़ॉर्म के लिए"
  },
  bn: {
    full: "কারুশিল্প বাস্তুতন্ত্রের সমন্বিত, এআই-সক্ষম প্ল্যাটফর্মের জন্য উৎকর্ষ কেন্দ্র",
    short: "উৎকর্ষ কেন্দ্র",
    rest: "কারুশিল্প বাস্তুতন্ত্রের সমন্বিত, এআই-সক্ষম প্ল্যাটফর্মের জন্য"
  },
  as: {
    full: "কাৰুশিল্প পৰিস্থিতিতন্ত্ৰৰ একীকৃত, এআই-সক্ষম মঞ্চৰ বাবে উৎকৰ্ষ কেন্দ্ৰ",
    short: "উৎকৰ্ষ কেন্দ্ৰ",
    rest: "কাৰুশিল্প পৰিস্থিতিতন্ত্ৰৰ একীকৃত, এআই-সক্ষম মঞ্চৰ বাবে"
  },
  gu: {
    full: "હસ્તકલા નિવસનતંત્રના એકીકૃત, એઆઈ-સક્ષમ મંચ માટે શ્રેષ્ઠતા કેન્દ્ર",
    short: "શ્રેષ્ઠતા કેન્દ્ર",
    rest: "હસ્તકલા નિવસનતંત્રના એકીકૃત, એઆઈ-સક્ષમ મંચ માટે"
  },
  kn: {
    full: "ಕರಕುಶಲ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯ ಏಕೀಕೃತ, ಎಐ ಆಧಾರಿತ ವೇದಿಕೆಗಾಗಿ ಉತ್ಕೃಷ್ಟತಾ ಕೇಂದ್ರ",
    short: "ಉತ್ಕೃಷ್ಟತಾ ಕೇಂದ್ರ",
    rest: "ಕರಕುಶಲ ಪರಿಸರ ವ್ಯವಸ್ಥೆಯ ಏಕೀಕೃತ, ಎಐ ಆಧಾರಿತ ವೇದಿಕೆಗಾಗಿ"
  },
  ml: {
    full: "കരകൗശല ആവാസവ്യവസ്ഥയുടെ ഏകീകൃതവും എഐ അധിഷ്ഠിതവുമായ വേദിക്കായുള്ള മികവിന്റെ കേന്ദ്രം",
    short: "മികവിന്റെ കേന്ദ്രം",
    rest: "കരകൗശല ആവാസവ്യവസ്ഥയുടെ ഏകീകൃതവും എഐ അധിഷ്ഠിതവുമായ വേദിക്കായുള്ള"
  },
  mr: {
    full: "हस्तकला परिसंस्थेच्या एकीकृत, एआय-सक्षम व्यासपीठासाठी उत्कृष्टता केंद्र",
    short: "उत्कृष्टता केंद्र",
    rest: "हस्तकला परिसंस्थेच्या एकीकृत, एआय-सक्षम व्यासपीठासाठी"
  },
  ne: {
    full: "हस्तकला पारिस्थितिक प्रणालीको एकीकृत, एआई-सक्षम मञ्चका लागि उत्कृष्टता केन्द्र",
    short: "उत्कृष्टता केन्द्र",
    rest: "हस्तकला पारिस्थितिक प्रणालीको एकीकृत, एआई-सक्षम मञ्चका लागि"
  },
  or: {
    full: "କାରୁଶିଳ୍ପ ପରିସଂସ୍ଥାର ଏକୀକୃତ, ଏଆଇ-ସକ୍ଷମ ମଞ୍ଚ ପାଇଁ ଉତ୍କର୍ଷ କେନ୍ଦ୍ର",
    short: "ଉତ୍କର୍ଷ କେନ୍ଦ୍ର",
    rest: "କାରୁଶିଳ୍ପ ପରିସଂସ୍ଥାର ଏକୀକୃତ, ଏଆଇ-ସକ୍ଷମ ମଞ୍ଚ ପାଇଁ"
  },
  pa: {
    full: "ਦਸਤਕਾਰੀ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਦੇ ਏਕੀਕ੍ਰਿਤ, ਏਆਈ-ਆਧਾਰਿਤ ਪਲੇਟਫ਼ਾਰਮ ਲਈ ਉੱਤਮਤਾ ਕੇਂਦਰ",
    short: "ਉੱਤਮਤਾ ਕੇਂਦਰ",
    rest: "ਦਸਤਕਾਰੀ ਵਾਤਾਵਰਨ ਪ੍ਰਣਾਲੀ ਦੇ ਏਕੀਕ੍ਰਿਤ, ਏਆਈ-ਆਧਾਰਿਤ ਪਲੇਟਫ਼ਾਰਮ ਲਈ"
  },
  ta: {
    full: "கைவினைச் சுற்றுச்சூழல் அமைப்பின் ஒருங்கிணைந்த, செயற்கை நுண்ணறிவு சார்ந்த தளத்துக்கான சிறப்பு மையம்",
    short: "சிறப்பு மையம்",
    rest: "கைவினைச் சுற்றுச்சூழல் அமைப்பின் ஒருங்கிணைந்த, செயற்கை நுண்ணறிவு சார்ந்த தளத்துக்கான"
  },
  te: {
    full: "హస్తకళా పర్యావరణ వ్యవస్థ యొక్క ఏకీకృత, ఏఐ ఆధారిత వేదిక కోసం శ్రేష్ఠత్వ కేంద్రం",
    short: "శ్రేష్ఠత్వ కేంద్రం",
    rest: "హస్తకళా పర్యావరణ వ్యవస్థ యొక్క ఏకీకృత, ఏఐ ఆధారిత వేదిక కోసం"
  },
  ur: {
    full: "دستکاری کے ماحولیاتی نظام کے متحدہ، اے آئی پر مبنی پلیٹ فارم کے لیے عمدگی کا مرکز",
    short: "عمدگی کا مرکز",
    rest: "دستکاری کے ماحولیاتی نظام کے متحدہ، اے آئی پر مبنی پلیٹ فارم کے لیے"
  },
  ks: {
    full: "یکجا، اے آئی پؠٹھ مبنی دستکٲری ماحولیاتی نظام پلیٹ فارمس خٲطرٕ مرکزِ عمدگی",
    short: "مرکزِ عمدگی",
    rest: "یکجا، اے آئی پؠٹھ مبنی دستکٲری ماحولیاتی نظام پلیٹ فارمس خٲطرٕ"
  },
  sd: {
    full: "دستڪاريءَ جي ماحولياتي نظام جي متحد، اي آءِ تي ٻڌل پليٽ فارم لاءِ عمدگيءَ جو مرڪز",
    short: "عمدگيءَ جو مرڪز",
    rest: "دستڪاريءَ جي ماحولياتي نظام جي متحد، اي آءِ تي ٻڌل پليٽ فارم لاءِ"
  },
  mai: {
    full: "शिल्प पारिस्थितिकी तंत्रक एकीकृत, एआई-सक्षम मंचक लेल उत्कृष्टता केंद्र",
    short: "उत्कृष्टता केंद्र",
    rest: "शिल्प पारिस्थितिकी तंत्रक एकीकृत, एआई-सक्षम मंचक लेल"
  },
  doi: {
    full: "शिल्प पारिस्थितिकी तंत्र दे एकीकृत, एआई-सक्षम मंच लेई उत्कृश्टता केंदर",
    short: "उत्कृश्टता केंदर",
    rest: "शिल्प पारिस्थितिकी तंत्र दे एकीकृत, एआई-सक्षम मंच लेई"
  },
  kok: {
    full: "हस्तकला परिसंस्थेच्या एकसंध, एआय-सक्षम व्यासपीठा खातीर उत्कृश्टताय केंद्र",
    short: "उत्कृश्टताय केंद्र",
    rest: "हस्तकला परिसंस्थेच्या एकसंध, एआय-सक्षम व्यासपीठा खातीर"
  },
  sa: {
    full: "एकीकृतस्य एआई-सक्षमस्य हस्तकला-पारिस्थितिकतन्त्र-मञ्चस्य कृते उत्कृष्टता-केन्द्रम्",
    short: "उत्कृष्टता-केन्द्रम्",
    rest: "एकीकृतस्य एआई-सक्षमस्य हस्तकला-पारिस्थितिकतन्त्र-मञ्चस्य कृते"
  },
  brx: {
    full: "सिल्पनि बिखान्थिनि खौसे जानाय, एआइ गोनां प्लेटफर्मनि थाखाय उत्कृष्टता मिरु",
    short: "उत्कृष्टता मिरु",
    rest: "सिल्पनि बिखान्थिनि खौसे जानाय, एआइ गोनां प्लेटफर्मनि थाखाय"
  },
  mni: {
    full: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝꯒꯤ ꯑꯄꯨꯟꯕ, ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯄ꯭ꯂꯦꯠꯐꯣꯔꯝꯒꯤꯗꯃꯛ ꯑꯦꯛꯁꯤꯂꯦꯟꯁꯀꯤ ꯀꯦꯟꯗ꯭ꯔ",
    short: "ꯑꯦꯛꯁꯤꯂꯦꯟꯁꯀꯤ ꯀꯦꯟꯗ꯭ꯔ",
    rest: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯒꯤ ꯏꯀꯣꯁꯤꯁ꯭ꯇꯦꯝꯒꯤ ꯑꯄꯨꯟꯕ, ꯑꯦꯑꯥꯏ ꯁꯤꯖꯤꯟꯅꯕ ꯄ꯭ꯂꯦꯠꯐꯣꯔꯝꯒꯤꯗꯃꯛ"
  },
  sat: {
    full: "ᱠᱟᱹᱨᱤ ᱤᱠᱳᱥᱤᱥᱴᱮᱢ ᱨᱮᱭᱟᱜ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ, ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱯᱞᱮᱴᱯᱷᱚᱨᱢ ᱞᱟᱹᱜᱤᱫ ᱥᱚᱨᱮᱥ ᱥᱮᱱᱴᱟᱨ",
    short: "ᱥᱚᱨᱮᱥ ᱥᱮᱱᱴᱟᱨ",
    rest: "ᱠᱟᱹᱨᱤ ᱤᱠᱳᱥᱤᱥᱴᱮᱢ ᱨᱮᱭᱟᱜ ᱡᱚᱲᱟᱣ ᱟᱠᱟᱱ, ᱮᱟᱭᱤ ᱛᱮ ᱪᱟᱞᱟᱜ ᱯᱞᱮᱴᱯᱷᱚᱨᱢ ᱞᱟᱹᱜᱤᱫ"
  }
};

/** The name in `locale`, or null on an English page. */
export function centreName(locale: Locale): CentreName | null {
  return locale === DEFAULT_LOCALE ? null : NAMES[locale];
}

/**
 * The site's name as a page in `locale` shows it. Only the Centre's own name is translated: another name
 * typed in the studio's settings is shown as it was typed.
 */
export function siteNameIn(locale: Locale, siteName: string): string {
  return (siteName.trim() === ENGLISH_CENTRE_NAME ? centreName(locale)?.full : null) ?? siteName;
}

/**
 * Languages whose name takes more than four lines beside the phone header's buttons, measured at 360px
 * on 27 December 2026: 8 in Tamil, 6 in Malayalam, 5 in Manipuri. There the phone header shows the short
 * name; the full one is the link's label and stands in the footer and in every wider header.
 */
const SHORT_ON_PHONES: ReadonlySet<Locale> = new Set(["ta", "ml", "mni"]);

export function phoneSiteName(locale: Locale, shown: string): string | undefined {
  const name = centreName(locale);
  return name && shown === name.full && SHORT_ON_PHONES.has(locale) ? name.short : undefined;
}

/** `lang` for the site's name as shown: "en" when a language page still shows a name nobody translated. */
export function siteNameLang(locale: Locale, shown: string): "en" | undefined {
  return locale === DEFAULT_LOCALE || shown === centreName(locale)?.full ? undefined : "en";
}
