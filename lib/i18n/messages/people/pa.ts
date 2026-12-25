import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const pa: Translation<typeof en> = {
  metaTitle: "ਲੋਕ",
  metaDescription:
    "Centre of Excellence ਦੇ ਫ਼ੈਕਲਟੀ ਮੈਂਬਰ, ਵਿਗਿਆਨੀ, ਖੋਜਕਾਰ, ਵਿਦਿਆਰਥੀ, ਕਰਮਚਾਰੀ, ਮਹਿਮਾਨ ਅਤੇ ਸਾਬਕਾ ਮੈਂਬਰ, ਉਨ੍ਹਾਂ ਦੀਆਂ ਖੋਜ ਰੁਚੀਆਂ ਅਤੇ ਪ੍ਰਕਾਸ਼ਨਾਂ ਸਮੇਤ।",
  eyebrow: "ਡਾਇਰੈਕਟਰੀ",
  title: "ਲੋਕ",
  description:
    "ਕੇਂਦਰ ਦੇ ਖੋਜਕਾਰ, ਵਿਦਿਆਰਥੀ ਅਤੇ ਕਰਮਚਾਰੀ, ਅਤੇ ਉਹ ਸਾਬਕਾ ਮੈਂਬਰ ਜਿਨ੍ਹਾਂ ਨੇ ਇੱਥੋਂ ਦਾ ਕੰਮ ਖੜ੍ਹਾ ਕੀਤਾ। ਨਾਮ ਨਾਲ ਖੋਜੋ, ਜਾਂ ਭੂਮਿਕਾ, ਵਿਭਾਗ ਜਾਂ ਖੋਜ ਰੁਚੀ ਅਨੁਸਾਰ ਸੂਚੀ ਨੂੰ ਸੀਮਤ ਕਰੋ।",
  directory: {
    filterLabel: "ਡਾਇਰੈਕਟਰੀ ਨੂੰ ਫ਼ਿਲਟਰ ਕਰੋ",
    searchLabel: "ਨਾਮ, ਭੂਮਿਕਾ, ਵਿਭਾਗ ਜਾਂ ਖੋਜ ਰੁਚੀ ਨਾਲ ਲੋਕਾਂ ਨੂੰ ਖੋਜੋ",
    searchPlaceholder: "ਲੋਕਾਂ ਨੂੰ ਖੋਜੋ",
    role: "ਭੂਮਿਕਾ",
    allRoles: "ਸਾਰੀਆਂ ਭੂਮਿਕਾਵਾਂ",
    department: "ਵਿਭਾਗ",
    allDepartments: "ਸਾਰੇ ਵਿਭਾਗ",
    interest: "ਖੋਜ ਰੁਚੀ",
    allInterests: "ਸਾਰੀਆਂ ਖੋਜ ਰੁਚੀਆਂ",
    kindOption: "{label} ({count})",
    noneMatch: "ਕੋਈ ਵਿਅਕਤੀ ਮੇਲ ਨਹੀਂ ਖਾਂਦਾ",
    noneMatchFiltered: "ਇਨ੍ਹਾਂ ਫ਼ਿਲਟਰਾਂ ਨਾਲ ਕੋਈ ਵਿਅਕਤੀ ਮੇਲ ਨਹੀਂ ਖਾਂਦਾ",
    matched: { one: "ਮੇਲ ਖਾਂਦੇ: {total} ਵਿੱਚੋਂ {count}", other: "ਮੇਲ ਖਾਂਦੇ: {total} ਵਿੱਚੋਂ {count}" },
    everyone: { one: "{count} ਵਿਅਕਤੀ", other: "{count} ਲੋਕ" },
    clearAll: "ਸਾਰੇ ਫ਼ਿਲਟਰ ਹਟਾਓ",
    truncated:
      "ਇਹ ਡਾਇਰੈਕਟਰੀ ਇੱਕ ਵਾਰ ਵਿੱਚ ਵੱਧ ਤੋਂ ਵੱਧ {cap} ਪ੍ਰੋਫ਼ਾਈਲਾਂ ਲੋਡ ਕਰਦੀ ਹੈ। ਜੋ ਵਿਅਕਤੀ ਇੱਥੇ ਨਹੀਂ ਦਿਸ ਰਿਹਾ, ਉਸ ਨੂੰ ਲੱਭਣ ਲਈ ਖੋਜੋ ਜਾਂ ਫ਼ਿਲਟਰ ਲਗਾਓ।",
    truncatedOmitted: {
      one: "ਇਹ ਡਾਇਰੈਕਟਰੀ ਇੱਕ ਵਾਰ ਵਿੱਚ ਵੱਧ ਤੋਂ ਵੱਧ {cap} ਪ੍ਰੋਫ਼ਾਈਲਾਂ ਲੋਡ ਕਰਦੀ ਹੈ, ਇਸ ਲਈ {count} ਹੋਰ ਵਿਅਕਤੀ ਇੱਥੇ ਸੂਚੀਬੱਧ ਨਹੀਂ ਹੈ। ਜੋ ਵਿਅਕਤੀ ਇੱਥੇ ਨਹੀਂ ਦਿਸ ਰਿਹਾ, ਉਸ ਨੂੰ ਲੱਭਣ ਲਈ ਖੋਜੋ ਜਾਂ ਫ਼ਿਲਟਰ ਲਗਾਓ।",
      other:
        "ਇਹ ਡਾਇਰੈਕਟਰੀ ਇੱਕ ਵਾਰ ਵਿੱਚ ਵੱਧ ਤੋਂ ਵੱਧ {cap} ਪ੍ਰੋਫ਼ਾਈਲਾਂ ਲੋਡ ਕਰਦੀ ਹੈ, ਇਸ ਲਈ {count} ਹੋਰ ਲੋਕ ਇੱਥੇ ਸੂਚੀਬੱਧ ਨਹੀਂ ਹਨ। ਜੋ ਵਿਅਕਤੀ ਇੱਥੇ ਨਹੀਂ ਦਿਸ ਰਿਹਾ, ਉਸ ਨੂੰ ਲੱਭਣ ਲਈ ਖੋਜੋ ਜਾਂ ਫ਼ਿਲਟਰ ਲਗਾਓ।"
    },
    emptyFiltered: "ਇਨ੍ਹਾਂ ਫ਼ਿਲਟਰਾਂ ਨਾਲ ਕੋਈ ਵਿਅਕਤੀ ਮੇਲ ਨਹੀਂ ਖਾਂਦਾ",
    emptyFilteredText: "ਛੋਟਾ ਸ਼ਬਦ ਖੋਜ ਕੇ ਦੇਖੋ, ਜਾਂ ਪੂਰੀ ਡਾਇਰੈਕਟਰੀ ਦੇਖਣ ਲਈ ਫ਼ਿਲਟਰ ਹਟਾਓ।",
    empty: "ਹਾਲੇ ਤੱਕ ਕੋਈ ਪ੍ਰੋਫ਼ਾਈਲ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਈ ਹੈ",
    emptyText: "ਪ੍ਰੋਫ਼ਾਈਲਾਂ ਪ੍ਰਕਾਸ਼ਿਤ ਹੁੰਦੇ ਹੀ ਲੋਕ ਇੱਥੇ ਦਿਖਾਈ ਦੇਣ ਲੱਗਦੇ ਹਨ।"
  },
  person: {
    notFound: "ਪ੍ਰੋਫ਼ਾਈਲ ਨਹੀਂ ਮਿਲੀ",
    notFoundText: "ਇਹ ਪ੍ਰੋਫ਼ਾਈਲ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    portrait: "{name} ਦੀ ਤਸਵੀਰ",
    contacts: "{name}: ਸੰਪਰਕ ਅਤੇ ਪ੍ਰੋਫ਼ਾਈਲਾਂ",
    email: "{name} ਨੂੰ ਈਮੇਲ ਕਰੋ",
    phone: "{name} ਨੂੰ ਫ਼ੋਨ ਕਰੋ",
    website: "{name} ਦੀ ਨਿੱਜੀ ਵੈੱਬਸਾਈਟ",
    linkedin: "{name} ਦੀ LinkedIn ਪ੍ਰੋਫ਼ਾਈਲ",
    scholar: "{name} ਦੀ Google Scholar ਪ੍ਰੋਫ਼ਾਈਲ",
    orcid: "{name} ਦਾ ORCID ਰਿਕਾਰਡ",
    github: "{name} ਦੀ GitHub ਪ੍ਰੋਫ਼ਾਈਲ",
    biography: "ਜੀਵਨੀ",
    interests: "ਖੋਜ ਰੁਚੀਆਂ",
    publications: "ਪ੍ਰਕਾਸ਼ਨ",
    publicationsCount: {
      one: "{count} ਪ੍ਰਕਾਸ਼ਨ, ਜਿਸ ਦੇ ਲੇਖਕਾਂ ਵਿੱਚ {name} ਸ਼ਾਮਲ ਹਨ।",
      other: "{count} ਪ੍ਰਕਾਸ਼ਨ, ਜਿਨ੍ਹਾਂ ਦੇ ਲੇਖਕਾਂ ਵਿੱਚ {name} ਸ਼ਾਮਲ ਹਨ।"
    },
    publicationsAll: { one: "ਪ੍ਰਕਾਸ਼ਨਾਂ ਦੀ ਸੂਚੀ ਵਿੱਚ ਇੱਕੋ-ਇੱਕ ਇੰਦਰਾਜ", other: "ਪ੍ਰਕਾਸ਼ਨਾਂ ਦੀ ਸੂਚੀ ਵਿੱਚ ਸਾਰੇ {count}" },
    publicationsShown: "ਇਸ ਸੂਚੀ ਵਿੱਚ {count} ਵਿੱਚੋਂ ਸਭ ਤੋਂ ਤਾਜ਼ਾ {shown} ਹਨ।",
    publicationsEvery: "{name} ਦੇ ਸਾਰੇ ਪ੍ਰਕਾਸ਼ਨ ਦੇਖੋ",
    view: "ਦੇਖੋ",
    viewFor: "ਪ੍ਰਕਾਸ਼ਨ: {title}",
    projects: "ਪ੍ਰੋਜੈਕਟ",
    projectsCount: {
      one: "{count} ਪ੍ਰੋਜੈਕਟ, ਜਿਸ ਦੀ ਟੀਮ ਵਿੱਚ {name} ਸ਼ਾਮਲ ਹਨ।",
      other: "{count} ਪ੍ਰੋਜੈਕਟ, ਜਿਨ੍ਹਾਂ ਦੀ ਟੀਮ ਵਿੱਚ {name} ਸ਼ਾਮਲ ਹਨ।"
    },
    projectsShown: "ਇੱਥੇ {count} ਪ੍ਰੋਜੈਕਟਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    projectsEvery: "ਸਾਰੇ ਪ੍ਰੋਜੈਕਟ ਦੇਖੋ",
    talks: "ਭਾਸ਼ਣ ਅਤੇ ਸਮਾਗਮ",
    talksText: "ਉਹ ਸਮਾਗਮ ਜਿਨ੍ਹਾਂ ਵਿੱਚ {name} ਨੇ ਭਾਸ਼ਣ ਦਿੱਤਾ।",
    talksShown: "{count} ਸਮਾਗਮਾਂ ਵਿੱਚੋਂ ਸਭ ਤੋਂ ਤਾਜ਼ਾ {shown} ਦਿਖਾਏ ਜਾ ਰਹੇ ਹਨ।"
  }
};
