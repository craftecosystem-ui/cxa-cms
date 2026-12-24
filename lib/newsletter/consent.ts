/**
 * The consent register — the sentence a person agrees to when they subscribe, and every earlier
 * wording of it.
 *
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE RULE THIS FILE EXISTS TO ENFORCE: **THE CONSENT TEXT SHOWN IS THE CONSENT TEXT STORED.**
 *
 * A consent record is evidence. It answers one question — "what exactly did this person agree to?" —
 * and it is worthless if the answer is assembled later from whatever the wording happens to be at the
 * time somebody asks. Two failure modes make that concrete, and this module closes both:
 *
 *   1. **The wording drifts.** An editor improves the sentence next year. If the stored record were a
 *      pointer at "the current text", every subscriber from this year would retroactively be recorded
 *      as having agreed to words they never saw. So `NewsletterSubscriber.consentText` holds a COPY,
 *      written at sign-up and never touched again.
 *
 *   2. **The PAGE is older than the SERVER.** A prerendered page, a page held in a browser's back-
 *      forward cache, a tab left open over a deploy: the form the person read can be one release
 *      behind the route that receives it. Storing the server's current text there would record
 *      agreement to a sentence that was never on their screen — a small lie, and precisely the kind
 *      that matters in a consent challenge.
 *
 *      So the FORM POSTS ITS VERSION, and the route looks the text up in this register by that
 *      version. A version this register does not know is REFUSED, with a sentence telling the reader
 *      to reload. That refusal is deliberate and is the whole mechanism: the alternatives are to store
 *      a text they never saw (dishonest) or to store nothing (no record at all).
 *
 * ⚠ HOW TO CHANGE THE WORDING. Add a NEW entry to `CONSENT_TEXTS` with a new date-stamped version and
 * point `CURRENT_CONSENT_VERSION` at it. **Never edit an existing entry** — the old rows reference it,
 * and editing it rewrites their evidence, which is the exact defect this file is built to prevent. The
 * old entries stay for ever; they cost a few hundred bytes and they are the only thing that can
 * explain a five-year-old row. Each language of the site has its own versioned entry (`2026-12-24.<code>`),
 * so a page in any language posts, and the record stores, the sentence that page showed.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 *
 * No `server-only` here, on purpose: the public sign-up component renders `consentText()` as the label
 * of its consent checkbox, so the text has to cross to the browser. There is nothing secret in it.
 */

import type { LanguageCode, Locale } from "@/lib/i18n/locales";

/**
 * The version identifier of the wording in force.
 *
 * A DATE, not a number: it is read by a person reconstructing what somebody agreed to, and "1 August
 * 2026" is a fact they can line up against a screenshot or a deploy log in a way that "v3" is not.
 */
export const CURRENT_CONSENT_VERSION = "2026-08-14";

/**
 * Every wording that has ever been shown, keyed by version.
 *
 * ⚠ APPEND ONLY. See the header. The entries are `readonly` at the type level as a reminder, not as
 * protection — nothing can stop a determined edit, so the rule is written down where it will be read.
 *
 * ⚠ NOT EXPORTED, DELIBERATELY, AND IT WAS. Nothing outside this file ever imported it: the form renders
 * `currentConsentFor(locale)` and the sign-up route calls `consentTextFor(version)`, which are the only two
 * questions anybody has of this register — "what do I show?" and "what did they see?". Exporting the map
 * as well offered a third way to ask them, `CONSENT_TEXTS[someVersion]`, which returns `undefined` for an
 * unknown version instead of the `null` both accessors normalise to; a caller that reached for the map and
 * stored that `undefined` would write an empty consent record, which is the one outcome this whole file
 * exists to prevent. Two functions, no map, no third path.
 */
const CONSENT_TEXTS: Readonly<Record<string, string>> = {
  "2026-08-14":
    "I would like the Centre to email me its newsletter. I understand my address will be used " +
    "for that and nothing else, that it will not be given or sold to anyone, and that every " +
    "message carries a one-click link to stop them — which works without signing in to anything.",
  "2026-12-24.hi":
    "मेरी इच्छा है कि केंद्र मुझे अपना न्यूज़लेटर ईमेल से भेजे। मुझे ज्ञात है कि मेरे पते का उपयोग केवल इसी के " +
    "लिए होगा, किसी अन्य काम के लिए नहीं; यह न किसी को दिया जाएगा, न बेचा जाएगा; और हर संदेश में एक क्लिक से " +
    "ये संदेश बंद करने का लिंक होगा — जो कहीं भी साइन इन किए बिना काम करता है।",
  "2026-12-24.bn":
    "আমি চাই, কেন্দ্র তার নিউজলেটার আমাকে ইমেলে পাঠাক। আমি অবগত যে আমার ঠিকানা কেবল এই কাজেই ব্যবহার করা " +
    "হবে, অন্য কোনও কাজে নয়; এটি কাউকে দেওয়া বা বিক্রি করা হবে না; এবং প্রতিটি বার্তায় এক ক্লিকে এই বার্তাগুলি " +
    "বন্ধ করার একটি লিংক থাকবে — যা কোথাও সাইন ইন না করেই কাজ করে।",
  // BEGIN GENERATED CONSENT WORDINGS — from the translators' consent files; regenerated only while unreleased, then append-only like the rest.
  "2026-12-24.as":
    "মই কেন্দ্ৰৰ পৰা ইমেইলযোগে ইয়াৰ নিউজলেটাৰ পাব বিচাৰোঁ। মই বুজি পাওঁ যে মোৰ ঠিকনা কেৱল সেই কামৰ " +
    "বাবেহে ব্যৱহাৰ কৰা হ’ব, আন একো কামত নহয়; ইয়াক কাকো দিয়া বা বিক্ৰী কৰা নহ’ব; আৰু প্ৰতিটো বাৰ্তাত " +
    "সেইবোৰ বন্ধ কৰিবলৈ এক-ক্লিকৰ লিংক থাকিব — যিটোৱে কোনো ঠাইত ছাইন ইন নকৰাকৈয়ে কাম কৰে।",
  "2026-12-24.brx":
    "मिरुआ आंनो गावनि खौरां लाइजामखौ इमेइलजों हरनायखौ आं लुबैयो। आं बुजियो जे आंनि थंखौ बे खामानिनि " +
    "थाखायसो बाहायगोन, गुबुन जेबोनि थाखाय नङा; बेखौ सोरबानोबो होजालिया एबा फानजालिया; आरो जायखि लाइजामआव " +
    "बेफोरखौ बन्द खालामनो मोनसे क्लिकनि लिंक थागोन — जाय जेरावबो साइन इन खालामनाय गैयै खामानि मावो।",
  "2026-12-24.doi":
    "मेरी इच्छा ऐ जे केंदर मिगी अपना न्यूजलैटर ई-मेल राहें भेजै। मिगी पता ऐ जे मेरे पते दा इस्तेमाल सिर्फ " +
    "इस्सै लेई होग, होर कुसै कम्मै लेई नेईं; जे एह् नां कुसै गी दित्ता जाग ते नां बेचेआ जाग; ते जे हर " +
    "सनेहे च उनेंगी बंद करने लेई इक क्लिक आह्ला लिंक होग — जेह्ड़ा कुसै बी चीजै च साइन इन कीते बगैर कम्म " +
    "करदा ऐ।",
  "2026-12-24.gu":
    "હું ઇચ્છું છું કે કેન્દ્ર મને તેનું ન્યૂઝલેટર ઈમેલ દ્વારા મોકલે. હું સમજું છું કે મારા સરનામાનો " +
    "ઉપયોગ ફક્ત તે માટે જ થશે, બીજા કશા માટે નહીં; કે તે કોઈને આપવામાં કે વેચવામાં આવશે નહીં; અને કે દરેક " +
    "સંદેશમાં તેમને બંધ કરવા માટેની એક ક્લિકની લિંક હશે — જે ક્યાંય સાઇન ઇન કર્યા વિના કામ કરે છે.",
  "2026-12-24.kn":
    "ಕೇಂದ್ರವು ತನ್ನ ಸುದ್ದಿಪತ್ರವನ್ನು ನನಗೆ ಇಮೇಲ್ ಮೂಲಕ ಕಳುಹಿಸಬೇಕೆಂದು ನಾನು ಬಯಸುತ್ತೇನೆ. ನನ್ನ ವಿಳಾಸವನ್ನು ಅದಕ್ಕೆ " +
    "ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ, ಬೇರೆ ಯಾವುದಕ್ಕೂ ಅಲ್ಲ; ಅದನ್ನು ಯಾರಿಗೂ ನೀಡಲಾಗುವುದೂ ಇಲ್ಲ, ಮಾರಾಟ ಮಾಡಲಾಗುವುದೂ ಇಲ್ಲ; " +
    "ಮತ್ತು ಪ್ರತಿ ಸಂದೇಶದಲ್ಲೂ ಈ ಇಮೇಲ್‌ಗಳನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ನಿಲ್ಲಿಸುವ ಲಿಂಕ್ ಇರುತ್ತದೆ — ಅದು ಯಾವುದಕ್ಕೂ " +
    "ಸೈನ್ ಇನ್ ಮಾಡದೆಯೇ ಕೆಲಸ ಮಾಡುತ್ತದೆ — ಎಂಬುದನ್ನು ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ.",
  "2026-12-24.kok":
    "केंद्रान आपलें न्यूजलेटर म्हाका ईमेलान धाडचें, अशी म्हजी इत्सा आसा. म्हाका कळटा की म्हज्या पत्त्याचो " +
    "वापर फकत हाचे खातीरच जातलो आनी हेर कशाकूच न्हय, तो कोणाकूच दिवचो ना वा विकचो ना, आनी दरेक संदेशांत " +
    "ते संदेश बंद करपा खातीर एका क्लिकाची लिंक आसतली — जी खंयच साइन इन करिनासतना काम करता.",
  "2026-12-24.ks":
    "مےٚ چھےٚ خواہش زِ مرکز سوزِ مےٚ پنُن نیوز لیٹر ای میلہِ ذریعہٕ۔ مےٚ چھُ معلوم زِ میون پتہٕ یِیہِ " +
    "صِرف امہِ خٲطرٕ استعمال کرنہٕ، کُنہِ بییہِ کامہِ خٲطرٕ نہٕ؛ زِ یہِ یِیہِ نہٕ کٲنٛسہِ دِنہٕ یا کِنہٕ؛ " +
    "تہٕ زِ ہر پٲغامس منٛز آسہِ اکِس کلِکس سٟتؠ یِم پٲغام بنٛد کرنُک لِنک — یُس کُنہِ تہِ جایہِ سائن اِن " +
    "کرنہٕ ورٲے کٲم کران چھُ۔",
  "2026-12-24.mai":
    "हम चाहैत छी जे केंद्र हमरा अपन न्यूजलेटर ईमेलसँ पठाबय। हम बुझैत छी जे हमर पताक उपयोग मात्र ओही लेल " +
    "होएत, आन कोनो काजक लेल नहि; जे ई ककरो देल वा बेचल नहि जाएत; आ जे प्रत्येक संदेशमे ओकरा बन्न करबाक एक " +
    "क्लिकवला लिंक रहत — जे कतहु साइन इन कएने बिना काज करैत अछि।",
  "2026-12-24.ml":
    "കേന്ദ്രം അതിന്റെ വാർത്താപത്രിക എനിക്ക് ഇമെയിലായി അയയ്ക്കണമെന്ന് ഞാൻ ആഗ്രഹിക്കുന്നു. എന്റെ വിലാസം " +
    "അതിനു മാത്രമേ ഉപയോഗിക്കൂ, മറ്റൊന്നിനുമല്ല; അത് ആർക്കും നൽകുകയോ വിൽക്കുകയോ ചെയ്യില്ല; ഓരോ " +
    "സന്ദേശത്തിലും അവ നിർത്താനുള്ള ഒറ്റ ക്ലിക്ക് ലിങ്കുണ്ടാകും — ഒന്നിലും സൈൻ ഇൻ ചെയ്യാതെ അത് " +
    "പ്രവർത്തിക്കും — എന്നിവ ഞാൻ മനസ്സിലാക്കുന്നു.",
  "2026-12-24.mni":
    "ꯀꯦꯟꯗ꯭ꯔꯅꯥ ꯃꯁꯤꯒꯤ ꯅ꯭ꯌꯨꯖꯂꯦꯇꯔ ꯑꯩꯉꯣꯟꯗꯥ ꯏꯃꯦꯜ ꯇꯧꯅꯕꯥ ꯑꯩꯅꯥ ꯄꯥꯝꯃꯤ꯫ ꯑꯩꯒꯤ ꯑꯦꯗ꯭ꯔꯦꯁ ꯃꯁꯤꯒꯤꯗꯃꯛ ꯈꯛꯇꯥ ꯁꯤꯖꯤꯟꯅꯒꯅꯤ ꯑꯃꯁꯨꯡ " +
    "ꯑꯇꯣꯞꯄꯥ ꯀꯔꯤꯒꯨꯝꯕꯥ ꯑꯃꯠꯇꯗꯥ ꯁꯤꯖꯤꯟꯅꯔꯣꯢ, ꯃꯁꯤ ꯀꯅꯥꯒꯨꯝꯕꯥ ꯑꯃꯠꯇꯗꯥ ꯄꯤꯔꯣꯢ ꯅꯠꯇ꯭ꯔꯒꯥ ꯌꯣꯟꯊꯣꯛꯂꯣꯢ, ꯑꯃꯁꯨꯡ ꯄꯥꯎꯖꯦꯜ " +
    "ꯈꯨꯗꯤꯡꯃꯛꯇꯥ ꯃꯈꯣꯢ ꯊꯤꯡꯕꯥ ꯀ꯭ꯂꯤꯛ ꯑꯃꯈꯛꯀꯤ ꯂꯤꯉ꯭ꯛ ꯑꯃꯥ ꯌꯥꯎꯒꯅꯤ — ꯃꯁꯤ ꯀꯔꯤꯒꯨꯝꯕꯥ ꯑꯃꯠꯇꯗꯥ ꯁꯥꯢꯟ ꯏꯟ ꯇꯧꯗꯅꯥ ꯊꯕꯛ ꯇꯧꯏ — " +
    "ꯍꯥꯢꯕꯥ ꯑꯩꯅꯥ ꯈꯪꯏ꯫",
  "2026-12-24.mr":
    "केंद्राने मला त्याचे न्यूजलेटर ईमेलद्वारे पाठवावे, अशी माझी इच्छा आहे. मला समजते की माझ्या पत्त्याचा " +
    "वापर फक्त त्यासाठीच केला जाईल आणि इतर कशासाठीही नाही, तो कोणालाही दिला किंवा विकला जाणार नाही, आणि " +
    "प्रत्येक संदेशात ते संदेश थांबवण्यासाठी एका क्लिकची लिंक असेल — जी कुठेही साइन इन न करता काम करते.",
  "2026-12-24.ne":
    "केन्द्रले आफ्नो न्यूजलेटर मलाई इमेलमार्फत पठाओस् भन्ने म चाहन्छु। मलाई थाहा छ कि मेरो ठेगाना त्यसैका " +
    "लागि मात्र प्रयोग हुनेछ र अरू कुनै काममा होइन, यो कसैलाई दिइने वा बेचिने छैन, र हरेक सन्देशमा ती " +
    "सन्देश रोक्न एक क्लिकको लिङ्क हुनेछ — जसले कतै पनि साइन इन नगरी काम गर्छ।",
  "2026-12-24.or":
    "ମୁଁ ଚାହେଁ ଯେ କେନ୍ଦ୍ର ମୋତେ ଇମେଲ ମାଧ୍ୟମରେ ଏହାର ନ୍ୟୁଜଲେଟର ପଠାଉ। ମୁଁ ବୁଝେ ଯେ ମୋର ଠିକଣା କେବଳ ସେହି କାମରେ " +
    "ହିଁ ବ୍ୟବହୃତ ହେବ, ଅନ୍ୟ କୌଣସି କାମରେ ନୁହେଁ; ଏହା କାହାକୁ ଦିଆଯିବ ନାହିଁ କିମ୍ବା ବିକ୍ରି କରାଯିବ ନାହିଁ; ଏବଂ " +
    "ପ୍ରତ୍ୟେକ ବାର୍ତ୍ତାରେ ସେଗୁଡ଼ିକୁ ବନ୍ଦ କରିବା ପାଇଁ ଗୋଟିଏ କ୍ଲିକର ଲିଙ୍କ ଥିବ — ଯାହା କୌଣସି ସ୍ଥାନରେ ସାଇନ୍ ଇନ୍ " +
    "ନ କରି ମଧ୍ୟ କାମ କରେ।",
  "2026-12-24.pa":
    "ਮੇਰੀ ਇੱਛਾ ਹੈ ਕਿ ਕੇਂਦਰ ਮੈਨੂੰ ਆਪਣਾ ਨਿਊਜ਼ਲੈਟਰ ਈਮੇਲ ਰਾਹੀਂ ਭੇਜੇ। ਮੈਨੂੰ ਇਹ ਜਾਣਕਾਰੀ ਹੈ ਕਿ ਮੇਰੇ ਪਤੇ ਦੀ ਵਰਤੋਂ " +
    "ਸਿਰਫ਼ ਇਸੇ ਕੰਮ ਲਈ ਹੋਵੇਗੀ, ਕਿਸੇ ਹੋਰ ਕੰਮ ਲਈ ਨਹੀਂ; ਇਹ ਨਾ ਕਿਸੇ ਨੂੰ ਦਿੱਤਾ ਜਾਵੇਗਾ, ਨਾ ਕਿਸੇ ਨੂੰ ਵੇਚਿਆ " +
    "ਜਾਵੇਗਾ; ਅਤੇ ਹਰ ਸੁਨੇਹੇ ਵਿੱਚ ਇੱਕ ਕਲਿੱਕ ਨਾਲ ਇਹ ਸੁਨੇਹੇ ਬੰਦ ਕਰਨ ਦਾ ਲਿੰਕ ਹੋਵੇਗਾ — ਜੋ ਕਿਤੇ ਵੀ ਸਾਈਨ ਇਨ ਕੀਤੇ " +
    "ਬਿਨਾਂ ਕੰਮ ਕਰਦਾ ਹੈ।",
  "2026-12-24.sa":
    "केन्द्रं स्ववार्तापत्रं मह्यम् ई-पत्रेण प्रेषयेत् इति अहम् इच्छामि। अहं जानामि यत् मम सङ्केतस्य " +
    "उपयोगः तदर्थम् एव भविष्यति, अन्यस्मै कस्मैचित् अपि न; सः कस्मैचित् अपि न दास्यते, न विक्रेष्यते; " +
    "प्रत्येकस्मिन् सन्देशे च तान् सन्देशान् स्थगयितुम् एक-क्लिक-लिङ्कं भविष्यति — यत् कुत्रापि प्रवेशं " +
    "विना कार्यं करोति।",
  "2026-12-24.sat":
    "ᱤᱧ ᱥᱟᱱᱟᱭ ᱮᱫᱟ ᱡᱮ ᱥᱮᱱᱴᱟᱨ ᱫᱚ ᱟᱡᱟᱜ ᱠᱷᱚᱵᱚᱨ ᱥᱟᱠᱟᱢ ᱤᱧ ᱴᱷᱮᱱ ᱤᱢᱮᱞ ᱛᱮ ᱠᱩᱞᱟ᱾ ᱤᱧ ᱵᱩᱡᱷᱟᱹᱣ ᱮᱫᱟ ᱡᱮ ᱤᱧᱟᱹᱜ ᱴᱷᱤᱠᱟᱹᱱᱟ " +
    "ᱫᱚ ᱳᱱᱟ ᱞᱟᱹᱜᱤᱫ ᱜᱮ ᱵᱮᱵᱷᱟᱨᱚᱜ-ᱟ, ᱮᱴᱟᱜ ᱪᱮᱫ ᱞᱟᱹᱜᱤᱫ ᱦᱚᱸ ᱵᱟᱝ, ᱤᱧᱟᱹᱜ ᱴᱷᱤᱠᱟᱹᱱᱟ ᱫᱚ ᱡᱟᱸᱦᱟᱸᱭ ᱴᱷᱮᱱ ᱦᱚᱸ ᱵᱟᱝ ᱮᱢᱚᱜ-ᱟ " +
    "ᱟᱨ ᱡᱟᱸᱦᱟᱸᱭ ᱴᱷᱮᱱ ᱦᱚᱸ ᱵᱟᱝ ᱟᱹᱠᱷᱨᱤᱧᱚᱜ-ᱟ, ᱟᱨ ᱡᱚᱛᱚ ᱤᱢᱮᱞ ᱨᱮ ᱢᱤᱫ ᱠᱞᱤᱠ ᱛᱮ ᱱᱳᱣᱟ ᱤᱢᱮᱞᱠᱳ ᱵᱚᱸᱫᱚ ᱞᱟᱹᱜᱤᱫ ᱡᱚᱱᱚᱲ " +
    "ᱢᱮᱱᱟᱜ-ᱟ — ᱳᱱᱟ ᱡᱚᱱᱚᱲ ᱫᱚ ᱡᱟᱸᱦᱟᱸ ᱨᱮ ᱦᱚᱸ ᱵᱚᱞᱚᱜ ᱵᱮᱜᱚᱨ ᱪᱟᱞᱟᱜ-ᱟ᱾",
  "2026-12-24.sd":
    "منهنجي خواهش آهي ته مرڪز مون کي پنهنجو نيوز ليٽر اي ميل وسيلي موڪلي. مون کي خبر آهي ته منهنجو پتو " +
    "رڳو ان ڪم لاءِ استعمال ٿيندو، ٻئي ڪنهن ڪم لاءِ نه؛ ته اهو ڪنهن کي به نه ڏنو ويندو ۽ نه وڪرو ڪيو " +
    "ويندو؛ ۽ ته هر پيغام ۾ هڪ ڪلڪ سان پيغام بند ڪرڻ جي لنڪ هوندي — جيڪا ڪٿي به سائن ان ڪرڻ کان سواءِ ڪم " +
    "ڪري ٿي.",
  "2026-12-24.ta":
    "மையம் தனது செய்தி மடலை எனக்கு மின்னஞ்சலில் அனுப்ப வேண்டும் என விரும்புகிறேன். எனது முகவரி அதற்கு " +
    "மட்டுமே பயன்படுத்தப்படும், வேறு எதற்கும் அல்ல என்பதையும், அது யாருக்கும் வழங்கப்படவோ விற்கப்படவோ " +
    "மாட்டாது என்பதையும், ஒவ்வொரு செய்தியிலும் அவற்றை நிறுத்துவதற்கான ஒரே சொடுக்கு இணைப்பு இருக்கும் " +
    "என்பதையும் — அது எதிலும் உள்நுழையாமலேயே செயல்படும் என்பதையும் — நான் புரிந்துகொள்கிறேன்.",
  "2026-12-24.te":
    "కేంద్రం తన వార్తాలేఖను నాకు ఈమెయిల్‌లో పంపాలని నేను కోరుకుంటున్నాను. నా చిరునామాను దానికి మాత్రమే " +
    "ఉపయోగిస్తారని, మరే ఇతర పనికీ ఉపయోగించరని, దానిని ఎవరికీ ఇవ్వడం గానీ అమ్మడం గానీ చేయరని, ప్రతి " +
    "సందేశంలో ఒక్క క్లిక్‌తో వాటిని ఆపే లింక్ ఉంటుందని — అది దేనిలోనూ సైన్ ఇన్ చేయకుండానే పని చేస్తుందని " +
    "— నేను అర్థం చేసుకున్నాను.",
  "2026-12-24.ur":
    "میری خواہش ہے کہ مرکز مجھے اپنا نیوز لیٹر ای میل کے ذریعے بھیجے۔ مجھے علم ہے کہ میرے پتے کا استعمال " +
    "صرف اسی کام کے لیے ہوگا، کسی اور کام کے لیے نہیں؛ یہ نہ کسی کو دیا جائے گا، نہ کسی کو فروخت کیا جائے " +
    "گا؛ اور ہر پیغام میں ایک کلک سے یہ پیغامات بند کرنے کا لنک ہوگا — جو کہیں بھی سائن ان کیے بغیر کام " +
    "کرتا ہے۔"
  // END GENERATED CONSENT WORDINGS
};

/**
 * The wording in force for each language of the site. English is `CURRENT_CONSENT_VERSION`.
 *
 * Partial, so switching a language on never waits on this file: a language with no wording of its own
 * shows the English one, under `lang="en"`, and records the English version — what somebody agreed to
 * is always exactly what they were shown. Add the language's wording (append-only, above) and its
 * version here to change that.
 */
const CONSENT_VERSION_BY_LOCALE: Readonly<Partial<Record<LanguageCode, string>>> = {
  en: CURRENT_CONSENT_VERSION,
  hi: "2026-12-24.hi",
  bn: "2026-12-24.bn",
  // BEGIN GENERATED CONSENT VERSIONS — one line for each wording above.
  as: "2026-12-24.as",
  brx: "2026-12-24.brx",
  doi: "2026-12-24.doi",
  gu: "2026-12-24.gu",
  kn: "2026-12-24.kn",
  kok: "2026-12-24.kok",
  ks: "2026-12-24.ks",
  mai: "2026-12-24.mai",
  ml: "2026-12-24.ml",
  mni: "2026-12-24.mni",
  mr: "2026-12-24.mr",
  ne: "2026-12-24.ne",
  or: "2026-12-24.or",
  pa: "2026-12-24.pa",
  sa: "2026-12-24.sa",
  sat: "2026-12-24.sat",
  sd: "2026-12-24.sd",
  ta: "2026-12-24.ta",
  te: "2026-12-24.te",
  ur: "2026-12-24.ur"
  // END GENERATED CONSENT VERSIONS
};

/**
 * The version and wording a page in `locale` shows, so the form posts the one it displayed, and the
 * language that wording is in (`locale`, or English where the language has none yet).
 */
export function currentConsentFor(locale: Locale): { version: string; text: string; locale: Locale } {
  const own = CONSENT_VERSION_BY_LOCALE[locale];
  const version = own ?? CURRENT_CONSENT_VERSION;
  const text = CONSENT_TEXTS[version];
  if (!text) throw new Error(`No consent wording is registered for version "${version}".`);
  return { version, text, locale: own ? locale : "en" };
}

/**
 * The wording for a version, or `null` if this build has never heard of it.
 *
 * `null` is what the routes turn into a refusal. It is a normal, expected answer — a page cached from
 * an older release will produce it — and the sentence the routes show says so.
 */
export function consentTextFor(version: string | null | undefined): string | null {
  if (typeof version !== "string") return null;
  const trimmed = version.trim();
  if (trimmed.length === 0) return null;
  return CONSENT_TEXTS[trimmed] ?? null;
}

/** The wording in force, for the form to render. Throws only if the register and the pointer disagree. */
export function currentConsentText(): string {
  const text = CONSENT_TEXTS[CURRENT_CONSENT_VERSION];
  if (!text) {
    // Unreachable unless somebody moves the pointer without adding the entry — which is exactly the
    // mistake worth failing loudly on, at import time in development, rather than storing an empty
    // consent record in production.
    throw new Error(
      `CURRENT_CONSENT_VERSION is "${CURRENT_CONSENT_VERSION}" but CONSENT_TEXTS has no entry for it. ` +
        "Add the new wording to CONSENT_TEXTS — never repoint the version at an entry that does not exist."
    );
  }
  return text;
}

/**
 * The sentence shown to somebody whose page was too old to be accepted.
 *
 * Written as a complete, actionable instruction rather than "invalid consent version", because the
 * reader has done nothing wrong and the fix is one keystroke. `lib/api.ts` renders `message` verbatim,
 * so this is what they actually see.
 */
export const STALE_CONSENT_MESSAGE =
  "This page has been open since before the newsletter wording was last changed, so what you agreed " +
  "to and what we would have recorded are not the same thing — and recording the wrong one would be " +
  "worse than asking again. Reload the page and sign up once more; it takes a moment and nothing has " +
  "been saved.";
