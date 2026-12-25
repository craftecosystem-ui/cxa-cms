import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/gallery/en";

export const ta: Translation<typeof en> = {
  metaTitle: "படத்தொகுப்பு",
  metaTitlePage: "படத்தொகுப்பு, பக்கம் {page}",
  metaTitleType: "{name}, படத்தொகுப்பு",
  metaDescription:
    "மையத்தின் பயிலரங்குகள் மற்றும் களப்பணியிலிருந்து புகைப்படங்களும் திரைப்படங்களும், ஆல்பங்களாகத் தொகுக்கப்பட்டுள்ளன.",
  crumb: "படத்தொகுப்பு",
  eyebrow: "ஊடக மையம்",
  title: "படத்தொகுப்பு",
  deck: "மையத்தின் பயிலரங்குகள் மற்றும் களப்பணியிலிருந்து புகைப்படங்களும் திரைப்படங்களும்.",
  heroCaption: "{title}, {month}",
  filters: {
    label: "ஆல்பங்களை வடிகட்டுக",
    type: "ஆல்பத்தின் வகை",
    all: "அனைத்து ஆல்பங்களும்",
    year: "ஆண்டு",
    allYears: "அனைத்து ஆண்டுகளும்"
  },
  listHeading: "ஆல்பங்கள்",
  showingAll: { one: "உள்ள ஒரே ஆல்பம் காட்டப்படுகிறது", other: "அனைத்து {count} ஆல்பங்களும் காட்டப்படுகின்றன" },
  showingRange: "மொத்தம் {count} ஆல்பங்கள் — அவற்றில் {first}–{last} காட்டப்படுகின்றன",
  photographs: { one: "{count} புகைப்படம்", other: "{count} புகைப்படங்கள்" },
  films: { one: "{count} திரைப்படம்", other: "{count} திரைப்படங்கள்" },
  video: "காணொளி",
  emptyTitle: "முதல் ஆல்பம் வந்துகொண்டிருக்கிறது",
  emptyText: "ஆல்பங்கள் வெளியிடப்பட்டவுடன் இங்கே தோன்றும்.",
  noMatchTitle: "இங்கே இன்னும் ஆல்பங்கள் எதுவும் இல்லை",
  noMatchText: "வேறொரு வகையையோ ஆண்டையோ தேர்ந்தெடுத்துப் பாருங்கள்.",
  clear: "அனைத்து ஆல்பங்களும்",
  pastEndTitle: "பக்கம் {page} இல்லை",
  firstPage: "முதல் பக்கத்துக்குத் திரும்புக",
  creditsLine: "இந்தத் தளத்தில் உள்ள ஒவ்வொரு புகைப்படத்தையும் எடுத்தவரின் பெயர் குறிப்பிடப்பட்டுள்ளது.",
  creditsAction: "புகைப்பட நன்றி",
  album: {
    notFound: "ஆல்பம் கிடைக்கவில்லை",
    eyebrow: "ஆல்பம்",
    photographsOf: "புகைப்படங்கள்: {title}",
    films: "திரைப்படம்",
    filmOne: "திரைப்படம்: {title}",
    filmOf: "திரைப்படம் {n}, மொத்தம் {count}: {title}",
    openImage: "புகைப்படம் {n}, மொத்தம் {count} — திறக்க",
    openImageDescribed: "புகைப்படம் {n}, மொத்தம் {count} — திறக்க: {text}",
    stillAlt: "{kind} ஒன்றின் நிலைப்படம்: {title}",
    photoAlt: "புகைப்படம்: {title}",
    kinds: {
      video: "காணொளி",
      panorama: "360° பனோரமா",
      tour: "மெய்நிகர் சுற்றுலா"
    },
    emptyTitle: "புகைப்படங்கள் விரைவில் சேர்க்கப்படும்",
    emptyText: "அவை சேர்க்கப்பட்டவுடன் இங்கே தோன்றும்.",
    about: "இந்த ஆல்பத்தைப் பற்றி",
    collection: "சேகரிப்பு",
    place: "இடம்",
    date: "நாள்",
    photographs: "புகைப்படங்கள்",
    filmsCount: "திரைப்படங்கள்",
    credit: "நன்றி",
    tags: "கருப்பொருள்கள்",
    allAlbums: "அனைத்து ஆல்பங்களும்",
    metaDescription: "{title} ஆல்பத்திலிருந்து {counted}"
  }
};
