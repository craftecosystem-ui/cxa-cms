import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const pa: Translation<typeof en> = {
  pageHero: {
    coverAlt: "ਕਵਰ ਤਸਵੀਰ: {title}"
  },
  breadcrumbs: {
    label: "ਪੰਨੇ ਦਾ ਰਸਤਾ"
  },
  toolbar: {
    time: "ਸਮਾਂ",
    anyTime: "ਕੋਈ ਵੀ ਸਮਾਂ",
    from: "ਕਦੋਂ ਤੋਂ",
    to: "ਕਦੋਂ ਤੱਕ",
    apply: "ਲਾਗੂ ਕਰੋ",
    filters: "ਫ਼ਿਲਟਰ"
  },
  resultSummary: {
    none: "ਦਿਖਾਉਣ ਲਈ ਕੋਈ {singular} ਨਹੀਂ ਹੈ",
    all: { one: "ਇੱਥੇ {total} {noun} ਹੈ", other: "ਇੱਥੇ ਕੁੱਲ {total} {noun} ਹਨ" },
    range: "{noun}: ਕੁੱਲ {total} ਵਿੱਚੋਂ {first}–{last} ਇੱਥੇ ਹਨ",
    atLeast: "ਘੱਟੋ-ਘੱਟ {count}",
    capOmitted: {
      one: "ਇਸ ਸੂਚੀ ਦੀ ਸੀਮਾ: {cap} {plural}। {left}: {omitted} ਹੋਰ ਨਤੀਜਾ ਇਸ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਹੈ।",
      other: "ਇਸ ਸੂਚੀ ਦੀ ਸੀਮਾ: {cap} {plural}। {left}: {omitted} ਹੋਰ ਨਤੀਜੇ ਇਸ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਹਨ।"
    },
    omitted: {
      one: "{left}: {omitted} ਹੋਰ ਨਤੀਜਾ ਇਸ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਹੈ।",
      other: "{left}: {omitted} ਹੋਰ ਨਤੀਜੇ ਇਸ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਹਨ।"
    },
    capOnly: "ਇਸ ਸੂਚੀ ਦੀ ਸੀਮਾ: {cap} {plural}। ਖੋਜ ਨਾਲ ਮੇਲ ਖਾਂਦੇ ਹੋਰ ਨਤੀਜੇ ਵੀ ਹਨ, ਜੋ ਇਸ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਹਨ।",
    cut: "ਇਹ ਸੂਚੀ ਵਿਚਾਲੇ ਹੀ ਰੋਕ ਦਿੱਤੀ ਗਈ ਹੈ। ਇੱਥੇ ਜਿੰਨੇ ਹਨ, ਉਨ੍ਹਾਂ ਤੋਂ ਵੱਧ {plural} ਮੌਜੂਦ ਹਨ।"
  },
  personCard: {
    since: "{from} ਤੋਂ",
    until: "{to} ਤੱਕ",
    interests: "ਖੋਜ ਰੁਚੀਆਂ"
  },
  hero: {
    pictured: "ਤਸਵੀਰ ਵਿੱਚ",
    plateAlt: "ਤਸਵੀਰਾਂ ਦਾ ਸੰਗ੍ਰਹਿ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ਕੱਪੜਾ-ਆਧਾਰਿਤ ਦਸਤਕਾਰੀਆਂ",
    "Metal crafts": "ਧਾਤ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Stone crafts": "ਪੱਥਰ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Wood crafts": "ਲੱਕੜ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Leather crafts": "ਚਮੜੇ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Natural fibre and grass crafts": "ਕੁਦਰਤੀ ਰੇਸ਼ੇ ਅਤੇ ਘਾਹ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Mud-based crafts": "ਮਿੱਟੀ-ਆਧਾਰਿਤ ਦਸਤਕਾਰੀਆਂ",
    "Paper crafts": "ਕਾਗ਼ਜ਼ ਦੀਆਂ ਦਸਤਕਾਰੀਆਂ",
    "Miscellaneous crafts": "ਫੁਟਕਲ ਦਸਤਕਾਰੀਆਂ",
    Embroidery: "ਕਢਾਈ",
    "Hand block printing": "ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ",
    "Carpets, rugs and durries": "ਕਾਲੀਨ, ਗਲੀਚੇ ਅਤੇ ਦਰੀਆਂ",
    "Other textile-based crafts": "ਹੋਰ ਕੱਪੜਾ-ਆਧਾਰਿਤ ਦਸਤਕਾਰੀਆਂ",
    Silver: "ਚਾਂਦੀ",
    Gold: "ਸੋਨਾ",
    Bronze: "ਕਾਂਸੀ",
    Brass: "ਪਿੱਤਲ",
    Iron: "ਲੋਹਾ",
    Copper: "ਤਾਂਬਾ",
    "Other metal crafts": "ਧਾਤ ਦੀਆਂ ਹੋਰ ਦਸਤਕਾਰੀਆਂ",
    "Stone carving": "ਪੱਥਰ ਦੀ ਨੱਕਾਸ਼ੀ",
    "Stone inlay": "ਪੱਥਰ ਦੀ ਜੜਾਈ",
    "Other stone crafts": "ਪੱਥਰ ਦੀਆਂ ਹੋਰ ਦਸਤਕਾਰੀਆਂ",
    "Wooden artwares": "ਲੱਕੜ ਦੀਆਂ ਕਲਾ-ਵਸਤਾਂ",
    "Wood carving": "ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ",
    "Wood inlay and marquetry": "ਲੱਕੜ ਦੀ ਜੜਾਈ ਅਤੇ ਮਾਰਕੇਟਰੀ",
    "Wood turning and lacquer ware": "ਲੱਕੜ ਦਾ ਖਰਾਦੀ ਕੰਮ ਅਤੇ ਲਾਖ ਦਾ ਸਮਾਨ",
    "Wooden furniture": "ਲੱਕੜ ਦਾ ਫ਼ਰਨੀਚਰ",
    "Leather footwear": "ਚਮੜੇ ਦੇ ਜੁੱਤੇ",
    "Other leather articles": "ਚਮੜੇ ਦੀਆਂ ਹੋਰ ਵਸਤਾਂ",
    "Natural fibre": "ਕੁਦਰਤੀ ਰੇਸ਼ਾ",
    "Cane and bamboo": "ਬੈਂਤ ਅਤੇ ਬਾਂਸ",
    "Grass work": "ਘਾਹ ਦਾ ਕੰਮ",
    "Leaf, reed and rattan": "ਪੱਤੇ, ਕਾਨੇ ਅਤੇ ਬੈਂਤ",
    "Terracotta and pottery": "ਟੈਰਾਕੋਟਾ ਅਤੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
    "Other mud-based crafts": "ਮਿੱਟੀ-ਆਧਾਰਿਤ ਹੋਰ ਦਸਤਕਾਰੀਆਂ",
    "Folk painting": "ਲੋਕ ਚਿੱਤਰਕਾਰੀ",
    Jewellery: "ਗਹਿਣੇ",
    "Bone, horn and shell": "ਹੱਡੀ, ਸਿੰਗ ਅਤੇ ਸਿੱਪੀ",
    "Lac and wax": "ਲਾਖ ਅਤੇ ਮੋਮ",
    "Figurines and toys": "ਮੂਰਤੀਆਂ ਅਤੇ ਖਿਡੌਣੇ",
    "Musical instruments": "ਸੰਗੀਤ ਸਾਜ਼",
    "Glass and beads": "ਕੱਚ ਅਤੇ ਮਣਕੇ"
  },
  craftImages: {
    bandhani: {
      title: "ਬੰਧਨੀ ਬੰਨ੍ਹ-ਰੰਗਾਈ",
      region: "ਗੁਜਰਾਤ ਅਤੇ ਰਾਜਸਥਾਨ"
    },
    bidriware: {
      title: "ਬਿਦਰੀ ਜੜਾਈ",
      region: "ਬੀਦਰ, ਕਰਨਾਟਕ"
    },
    "block-print": {
      title: "ਹੱਥ ਨਾਲ ਠੱਪੇ ਦੀ ਛਪਾਈ",
      region: "ਬਗਰੂ ਅਤੇ ਸਾਂਗਾਨੇਰ, ਰਾਜਸਥਾਨ"
    },
    "blue-pottery": {
      title: "ਨੀਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
      region: "ਜੈਪੁਰ, ਰਾਜਸਥਾਨ"
    },
    "brass-casting": {
      title: "ਪਿੱਤਲ ਅਤੇ ਕੈਂਹ ਦਾ ਕੰਮ",
      region: "ਮੁਰਾਦਾਬਾਦ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼"
    },
    channapatna: {
      title: "ਚੰਨਾਪਟਨਾ ਦੇ ਲਾਖ ਚੜ੍ਹੇ ਖਿਡੌਣੇ",
      region: "ਚੰਨਾਪਟਨਾ, ਕਰਨਾਟਕ"
    },
    chikankari: {
      title: "ਚਿਕਨਕਾਰੀ ਕਢਾਈ",
      region: "ਲਖਨਊ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼"
    },
    dhokra: {
      title: "ਢੋਕਰਾ, ਮੋਮ ਦੇ ਸਾਂਚੇ ਦੀ ਢਲਾਈ",
      region: "ਬਸਤਰ, ਛੱਤੀਸਗੜ੍ਹ"
    },
    handloom: {
      title: "ਹੱਥ-ਖੱਡੀ ਦੀ ਬੁਣਾਈ",
      region: "ਕਾਂਚੀਪੁਰਮ, ਤਾਮਿਲਨਾਡੂ"
    },
    "harappan-carnelian": {
      title: "ਹੜੱਪਾਈ ਕਾਰਨੇਲੀਅਨ ਮਣਕੇ",
      region: "ਸਿੰਧੂ ਘਾਟੀ ਸੱਭਿਅਤਾ ਦੇ ਕਾਰਜ-ਸਥਾਨ, ਊਰ ਵਿੱਚ ਮਿਲੇ"
    },
    jaali: {
      title: "ਪੱਥਰ ਦੀ ਜਾਲੀ ਦਾ ਪਰਦਾ",
      region: "ਰਾਜਸਥਾਨ ਅਤੇ ਗੁਜਰਾਤ"
    },
    kalamkari: {
      title: "ਕਲਮਕਾਰੀ ਹੱਥ ਨਾਲ ਚਿੱਤਰਕਾਰੀ",
      region: "ਸ੍ਰੀਕਾਲਹਸਤੀ, ਆਂਧਰ ਪ੍ਰਦੇਸ਼"
    },
    kantha: {
      title: "ਕੰਥਾ ਦਾ ਚੱਲਦਾ ਟਾਂਕਾ",
      region: "ਬੰਗਾਲ"
    },
    "khurja-pottery": {
      title: "ਖੁਰਜਾ ਦੇ ਗਲੇਜ਼ ਵਾਲੇ ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
      region: "ਖੁਰਜਾ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼"
    },
    kolam: {
      title: "ਕੋਲਮ ਫ਼ਰਸ਼-ਚਿੱਤਰ",
      region: "ਤਾਮਿਲਨਾਡੂ"
    },
    "krishnanagar-clay": {
      title: "ਕ੍ਰਿਸ਼ਨਨਗਰ ਦੇ ਮਿੱਟੀ ਦੇ ਮਾਡਲ",
      region: "ਘੂਰਣੀ, ਕ੍ਰਿਸ਼ਨਨਗਰ, ਪੱਛਮੀ ਬੰਗਾਲ"
    },
    madhubani: {
      title: "ਮਧੂਬਨੀ ਚਿੱਤਰਕਾਰੀ",
      region: "ਮਿਥਿਲਾ, ਬਿਹਾਰ"
    },
    "mahabalipuram-sculpture": {
      title: "ਗ੍ਰੇਨਾਈਟ ਮੂਰਤੀਕਲਾ ਦਾ ਕਾਰਜ-ਸਥਾਨ",
      region: "ਮਹਾਬਲੀਪੁਰਮ, ਤਾਮਿਲਨਾਡੂ"
    },
    "nartiang-monoliths": {
      title: "ਨਰਤਿਆਂਗ ਦੇ ਪੱਥਰ ਦੇ ਸਮਾਰਕ",
      region: "ਪੱਛਮੀ ਜੈਂਤੀਆ ਹਿਲਜ਼, ਮੇਘਾਲਯ"
    },
    "papier-mache": {
      title: "ਪੇਪਰ-ਮਾਸ਼ੇ ਦਾ ਕਲਮਦਾਨ",
      region: "ਕਸ਼ਮੀਰ"
    },
    pashmina: {
      title: "ਪਸ਼ਮੀਨਾ ਦੀ ਹੱਥ-ਬੁਣਾਈ",
      region: "ਸ੍ਰੀਨਗਰ, ਕਸ਼ਮੀਰ"
    },
    patola: {
      title: "ਪਟੋਲਾ ਦੋਹਰਾ ਇਕਤ",
      region: "ਪਾਟਨ, ਗੁਜਰਾਤ"
    },
    pattachitra: {
      title: "ਪੱਟਚਿੱਤਰ ਸਕ੍ਰੌਲ ਚਿੱਤਰਕਾਰੀ",
      region: "ਰਘੁਰਾਜਪੁਰ, ਓਡੀਸ਼ਾ"
    },
    phulkari: {
      title: "ਫੁਲਕਾਰੀ ਦਾ ਰਫ਼ੂ ਟਾਂਕਾ",
      region: "ਪੰਜਾਬ"
    },
    pichwai: {
      title: "ਪਿਛਵਾਈ ਮੰਦਰ-ਪਰਦਾ",
      region: "ਨਾਥਦਵਾਰਾ, ਰਾਜਸਥਾਨ"
    },
    terracotta: {
      title: "ਮੰਦਰਾਂ ਦਾ ਟੈਰਾਕੋਟਾ ਕੰਮ",
      region: "ਬਿਸ਼ਨੂਪੁਰ, ਪੱਛਮੀ ਬੰਗਾਲ"
    },
    thanjavur: {
      title: "ਤੰਜਾਵੁਰ ਦੀ ਸੋਨੇ ਦੇ ਵਰਕ ਵਾਲੀ ਚਿੱਤਰਕਾਰੀ",
      region: "ਤੰਜਾਵੁਰ, ਤਾਮਿਲਨਾਡੂ"
    },
    warli: {
      title: "ਵਾਰਲੀ ਕੰਧ-ਚਿੱਤਰਕਾਰੀ",
      region: "ਪਾਲਘਰ, ਮਹਾਰਾਸ਼ਟਰ"
    },
    "wood-carving": {
      title: "ਲੱਕੜ ਦੀ ਨੱਕਾਸ਼ੀ",
      region: "ਓਡੀਸ਼ਾ"
    },
    zardozi: {
      title: "ਜ਼ਰਦੋਜ਼ੀ ਧਾਤ ਦੀ ਕਢਾਈ",
      region: "ਹੈਦਰਾਬਾਦ, ਤੇਲੰਗਾਨਾ"
    }
  },
  blocks: {
    researchHeading: "ਖੋਜ ਖੇਤਰ",
    researchEmptyTitle: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖੋਜ ਖੇਤਰ ਨਹੀਂ ਹੈ",
    researchEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖੋਜ ਖੇਤਰ ਨਹੀਂ ਹੈ।",
    exploreArea: "ਇਸ ਖੇਤਰ ਦੀ ਪੜਚੋਲ ਕਰੋ",
    peopleEmptyTitle: "{plural}: ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਨਹੀਂ ਹੈ",
    peopleEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਵਿਅਕਤੀ ਨਹੀਂ ਹੈ।",
    projectsEmptyStage: "ਇਸ ਪੜਾਅ ਵਿੱਚ ਹਾਲੇ ਕੋਈ ਪ੍ਰੋਜੈਕਟ ਨਹੀਂ ਹੈ",
    projectsEmpty: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪ੍ਰੋਜੈਕਟ ਨਹੀਂ ਹੈ",
    projectsEmptyStageText: "ਇਸ ਸਮੇਂ ਇਸ ਪੜਾਅ ਦਾ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪ੍ਰੋਜੈਕਟ ਨਹੀਂ ਹੈ।",
    projectsEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪ੍ਰੋਜੈਕਟ ਨਹੀਂ ਹੈ।",
    newsEmpty: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖ਼ਬਰ ਨਹੀਂ ਹੈ",
    newsEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਖ਼ਬਰ ਨਹੀਂ ਹੈ।",
    eventsEmptyPast: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪਿਛਲਾ ਸਮਾਗਮ ਨਹੀਂ ਹੈ",
    eventsEmptyUpcoming: "ਇਸ ਸਮੇਂ ਕੋਈ ਆਉਣ ਵਾਲਾ ਸਮਾਗਮ ਨਹੀਂ ਹੈ",
    eventsEmptyPastText: "ਸਮਾਗਮ ਖ਼ਤਮ ਹੋਣ ਤੋਂ ਬਾਅਦ ਇੱਥੇ ਆ ਜਾਂਦੇ ਹਨ।",
    eventsEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਸਮਾਗਮ ਨਹੀਂ ਹੈ।",
    partnersEmpty: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਭਾਈਵਾਲ ਸੰਸਥਾ ਨਹੀਂ ਹੈ",
    partnersEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਭਾਈਵਾਲ ਸੰਸਥਾ ਨਹੀਂ ਹੈ।",
    readMore: "ਹੋਰ ਪੜ੍ਹੋ",
    statsSuspended: "ਇਹ ਅੰਕੜੇ ਇਸ ਸਮੇਂ ਨਹੀਂ ਦਿਖਾਏ ਜਾ ਰਹੇ।",
    pictureMissing: "ਇਸ ਹਿੱਸੇ ਲਈ ਚੁਣੀ ਗਈ ਤਸਵੀਰ ਹੁਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    chapterPictureMissing: "ਇਸ ਅਧਿਆਇ ਲਈ ਹਾਲੇ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਚੁਣੀ ਗਈ ਹੈ।",
    researchNote: "ਇੱਥੇ {matched} ਖੋਜ ਖੇਤਰਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    peopleNote: "{plural}: ਕੁੱਲ {matched} ਵਿੱਚੋਂ {shown} ਇੱਥੇ ਹਨ।",
    partnersNote: "ਇੱਥੇ {matched} ਭਾਈਵਾਲ ਸੰਸਥਾਵਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    projectsNote: "ਇੱਥੇ {matched} ਪ੍ਰੋਜੈਕਟਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    newsNote: "ਇੱਥੇ {matched} ਖ਼ਬਰਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    eventsNote: "ਇੱਥੇ {matched} ਸਮਾਗਮਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    eventsSplit: "{date} ਦੇ ਹਿਸਾਬ ਨਾਲ ਦੋ ਹਿੱਸਿਆਂ ਵਿੱਚ ਵੰਡ: ਆਉਣ ਵਾਲੇ ਸਮਾਗਮ ਪਹਿਲਾਂ, ਫਿਰ ਪਿਛਲੇ ਸਮਾਗਮ।",
    eventsBefore: "{date} ਤੋਂ ਪਹਿਲਾਂ ਸਮਾਪਤ ਹੋਏ ਸਮਾਗਮ, ਸਭ ਤੋਂ ਤਾਜ਼ਾ ਪਹਿਲਾਂ।",
    eventsFrom: "{date} ਨੂੰ ਜਾਂ ਉਸ ਤੋਂ ਬਾਅਦ ਆਉਣ ਵਾਲੇ ਸਮਾਗਮ, ਸਭ ਤੋਂ ਨੇੜਲੇ ਪਹਿਲਾਂ।",
    register: "ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਕਰੋ",
    registerFor: "ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਕਰੋ: {title}",
    albumsNote: "ਇੱਥੇ {matched} ਐਲਬਮਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    picturesNote: "ਇੱਥੇ {matched} ਤਸਵੀਰਾਂ ਵਿੱਚੋਂ {shown} ਹਨ।",
    picturesRail: "{name} — ਖਿਸਕਾਈਆਂ ਜਾ ਸਕਣ ਵਾਲੀਆਂ ਤਸਵੀਰਾਂ",
    pictureCount: { one: "{count} ਤਸਵੀਰ", other: "{count} ਤਸਵੀਰਾਂ" },
    opensInNewTab: " (ਨਵੀਂ ਟੈਬ ਵਿੱਚ ਖੁੱਲ੍ਹਦਾ ਹੈ)",
    linkUnavailable: "ਇਹ ਲਿੰਕ ਹਾਲੇ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    peopleKinds: {
      all: "ਲੋਕ",
      FACULTY: "ਫ਼ੈਕਲਟੀ ਮੈਂਬਰ",
      SCIENTIST: "ਵਿਗਿਆਨੀ",
      RESEARCHER: "ਖੋਜਕਾਰ",
      STUDENT: "ਵਿਦਿਆਰਥੀ",
      STAFF: "ਕਰਮਚਾਰੀ",
      VISITOR: "ਮਹਿਮਾਨ",
      ALUMNUS: "ਸਾਬਕਾ ਮੈਂਬਰ",
      DC_HANDICRAFTS: "ਵਿਕਾਸ ਕਮਿਸ਼ਨਰ (ਹਸਤਸ਼ਿਲਪ) ਦੀਆਂ ਪ੍ਰੋਫ਼ਾਈਲਾਂ"
    },
    bannerPictureMissing: "ਇਸ ਬੈਨਰ ਲਈ ਹਾਲੇ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਚੁਣੀ ਗਈ ਹੈ।",
    stagePictureMissing: "ਇਸ ਪੜਾਅ ਲਈ ਹਾਲੇ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਚੁਣੀ ਗਈ ਹੈ।",
    cardPictureMissing: "ਇਸ ਕਾਰਡ ਲਈ ਚੁਣੀ ਗਈ ਤਸਵੀਰ ਹੁਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    railEmpty: "ਇਸ ਕਤਾਰ ਵਿੱਚ ਹਾਲੇ ਕੋਈ ਕਾਰਡ ਸ਼ਾਮਲ ਨਹੀਂ ਕੀਤਾ ਗਿਆ ਹੈ।",
    railLabel: "{name} — ਖਿਸਕਾਈ ਜਾ ਸਕਣ ਵਾਲੀ ਕਤਾਰ",
    railCardNoTitle: "ਇਸ ਕਾਰਡ ਵਿੱਚ ਲਿੰਕ ਹੈ ਪਰ ਸਿਰਲੇਖ ਨਹੀਂ, ਇਸ ਲਈ ਇਸ ਨੂੰ ਲਿੰਕ ਵਜੋਂ ਨਹੀਂ ਦਿਖਾਇਆ ਗਿਆ ਹੈ।",
    mapUnplaced: {
      one: "{count} ਦਸਤਕਾਰੀ ਅਜਿਹੀ ਥਾਂ ਤੋਂ ਹੈ ਜੋ ਨਕਸ਼ੇ ਉੱਤੇ ਨਹੀਂ ਦਿਖਾਈ ਗਈ।",
      other: "{count} ਦਸਤਕਾਰੀਆਂ ਅਜਿਹੀਆਂ ਥਾਵਾਂ ਤੋਂ ਹਨ ਜੋ ਨਕਸ਼ੇ ਉੱਤੇ ਨਹੀਂ ਦਿਖਾਈਆਂ ਗਈਆਂ।"
    },
    galleryEmptyAlbums: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਐਲਬਮ ਨਹੀਂ ਹੈ",
    galleryEmptyPictures: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਹੈ",
    galleryEmptyAlbumsText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਐਲਬਮ ਨਹੀਂ ਹੈ।",
    galleryEmptyPicturesText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਹੈ।",
    downloadsEmptyCategory: "{category}: ਹਾਲੇ ਕੋਈ ਫ਼ਾਈਲ ਨਹੀਂ ਹੈ",
    downloadsEmpty: "ਹਾਲੇ ਡਾਊਨਲੋਡ ਲਈ ਕੋਈ ਫ਼ਾਈਲ ਨਹੀਂ ਹੈ",
    downloadsEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਫ਼ਾਈਲ ਨਹੀਂ ਹੈ।",
    publicationsEmptyKind: "{kind}: ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੁਝ ਨਹੀਂ ਹੈ",
    publicationsEmpty: "ਹਾਲੇ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪ੍ਰਕਾਸ਼ਨ ਨਹੀਂ ਹੈ",
    publicationsEmptyText: "ਇਸ ਸਮੇਂ ਦਿਖਾਉਣ ਲਈ ਕੋਈ ਪ੍ਰਕਾਸ਼ਨ ਨਹੀਂ ਹੈ।",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ਖੋਜ ਪੱਤ੍ਰਿਕਾਵਾਂ ਦੇ ਲੇਖ",
      CONFERENCE_PAPER: "ਕਾਨਫ਼ਰੰਸ ਪੇਪਰ",
      BOOK: "ਕਿਤਾਬਾਂ",
      BOOK_CHAPTER: "ਕਿਤਾਬਾਂ ਦੇ ਅਧਿਆਇ",
      PATENT: "ਪੇਟੈਂਟ",
      DATASET: "ਡਾਟਾਸੈੱਟ",
      SOFTWARE: "ਸਾਫ਼ਟਵੇਅਰ",
      PREPRINT: "ਪ੍ਰੀਪ੍ਰਿੰਟ",
      THESIS: "ਖੋਜ-ਪ੍ਰਬੰਧ",
      REPORT: "ਰਿਪੋਰਟਾਂ",
      FLYER: "ਪਰਚੇ",
      BOOKLET: "ਕਿਤਾਬਚੇ"
    },
    videoMissing: "ਇਹ ਵੀਡੀਓ ਇਸ ਸਮੇਂ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    steps: {
      open: "ਹੁਣ ਖੁੱਲ੍ਹਾ ਹੈ",
      closed: "ਬੰਦ",
      coming: "ਹਾਲੇ ਖੁੱਲ੍ਹਾ ਨਹੀਂ",
      closingDate: "ਆਖ਼ਰੀ ਤਾਰੀਖ਼:",
      closesIn: "{count} ਦਿਨ ਬਾਕੀ",
      closesTomorrow: "ਕੱਲ੍ਹ ਆਖ਼ਰੀ ਦਿਨ ਹੈ",
      closesToday: "ਅੱਜ ਆਖ਼ਰੀ ਦਿਨ ਹੈ",
      passedYesterday: "ਇਹ ਤਾਰੀਖ਼ ਕੱਲ੍ਹ ਲੰਘ ਗਈ",
      passedAgo: "ਇਹ ਤਾਰੀਖ਼ {count} ਦਿਨ ਪਹਿਲਾਂ ਲੰਘ ਗਈ",
      openStep: "ਇਹ ਪੜਾਅ ਖੋਲ੍ਹੋ"
    },
    pillars: {
      bases: "ਜੀਵੰਤ ਪੁਰਾਲੇਖ",
      field: "ਫ਼ੀਲਡ ਰਿਕਾਰਡ",
      systems: "ਬੁੱਧੀਮਤਾ ਦੀ ਪਰਤ"
    },
    pillarLines: {
      bases: "ਕੇਂਦਰ ਕੋਲ ਮੌਜੂਦ ਹਰ ਸਮੱਗਰੀ, ਤਕਨੀਕ ਅਤੇ ਨਮੂਨਾ — ਸੰਗਠਿਤ ਰੂਪ ਵਿੱਚ, ਖੋਜਣਯੋਗ।",
      field: "ਫ਼ੀਲਡ ਦੇ ਕੰਮ ਤੋਂ ਜੋ ਕੁਝ ਆਉਂਦਾ ਹੈ — ਉਸ ਥਾਂ, ਉਨ੍ਹਾਂ ਹੱਥਾਂ ਅਤੇ ਉਸ ਸੰਦਰਭ ਸਮੇਤ ਦਰਜ, ਜਿੱਥੋਂ ਉਹ ਆਇਆ।",
      systems: "ਉਹ ਪਰਤ ਜੋ ਇਨ੍ਹਾਂ ਸਭ ਉੱਤੇ ਵਿਚਾਰ ਕਰਦੀ ਹੈ ਅਤੇ ਰਿਕਾਰਡਾਂ ਨੂੰ ਜੋੜ ਕੇ ਨਵੇਂ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਦਿੰਦੀ ਹੈ।"
    },
    fallbackHeadings: {
      DOWNLOADS: "ਡਾਊਨਲੋਡ",
      EVENT_SHOWCASE: "ਸਮਾਗਮ",
      GALLERY: "ਗੈਲਰੀ",
      NEWS_SHOWCASE: "ਖ਼ਬਰਾਂ",
      PARTNER_LOGOS: "ਭਾਈਵਾਲ ਸੰਸਥਾਵਾਂ",
      PEOPLE_SHOWCASE: "ਲੋਕ",
      PROJECT_SHOWCASE: "ਪ੍ਰੋਜੈਕਟ",
      PUBLICATION_LIST: "ਪ੍ਰਕਾਸ਼ਨ",
      FAQ: "ਸਵਾਲ ਅਤੇ ਜਵਾਬ",
      LINK_GRID: "ਲਿੰਕ",
      PLATFORM_PILLARS: "ਪਲੇਟਫ਼ਾਰਮ ਦੇ ਥੰਮ੍ਹ",
      PROCESS_STEPS: "ਇਹ ਕਿਵੇਂ ਬਣਦਾ ਹੈ",
      STATS: "ਮੁੱਖ ਅੰਕੜੇ",
      TIMELINE: "ਸਮਾਂ-ਰੇਖਾ",
      HORIZONTAL_RAIL: "ਕਾਰਡਾਂ ਦੀ ਕਤਾਰ",
      ACTION_STEPS: "ਪਾਲਣ ਕਰਨ ਵਾਲੇ ਪੜਾਅ",
      FEATURE_GRID: "ਮੁੱਖ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ"
    },
    timelineLabel: "{heading} — ਸਮਾਂ-ਰੇਖਾ",
    chapterOf: "ਕੁੱਲ {total} ਵਿੱਚੋਂ ਅਧਿਆਇ {index}"
  },
  indiaMap: {
    crafts: { one: "{count} ਦਸਤਕਾਰੀ", other: "{count} ਦਸਤਕਾਰੀਆਂ" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", ਜਿਨ੍ਹਾਂ ਵਿੱਚ {name} ਵੀ ਸ਼ਾਮਲ ਹੈ",
    contactSheet: "ਕਾਂਟੈਕਟ ਸ਼ੀਟ: {title}"
  },
  video: {
    untitled: "ਵੀਡੀਓ",
    frameUntitled: "ਸ਼ਾਮਲ ਕੀਤਾ ਮੀਡੀਆ",
    play: "ਚਲਾਓ: ",
    watch: "ਇਹ ਵੀਡੀਓ ਦੇਖੋ",
    loadsFrom: "ਇਸ ਨੂੰ ਚਲਾਉਣ ’ਤੇ ਪਲੇਅਰ {host} ਤੋਂ ਲੋਡ ਹੁੰਦਾ ਹੈ।",
    unavailable: "ਇਹ ਵੀਡੀਓ ਇਸ ਸਮੇਂ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",
    stopDocked: "{title} ਰੋਕੋ ਅਤੇ ਕੋਨੇ ਵਾਲਾ ਪਲੇਅਰ ਬੰਦ ਕਰੋ",
    captions: "ਕੈਪਸ਼ਨ",
    cannotPlay: "ਇਹ ਵੀਡੀਓ ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਨਹੀਂ ਚੱਲ ਸਕਦੀ।",
    downloadInstead: "ਇਸ ਦੀ ਥਾਂ ਫ਼ਾਈਲ ਡਾਊਨਲੋਡ ਕਰੋ",
    speed: "ਰਫ਼ਤਾਰ",
    rate: "{rate}×",
    openFile: "ਵੀਡੀਓ ਫ਼ਾਈਲ ਖੋਲ੍ਹੋ",
    docked: "ਇਹ ਵੀਡੀਓ ਸਕਰੀਨ ਦੇ ਕੋਨੇ ਵਿੱਚ ਚੱਲ ਰਹੀ ਹੈ। ਇਸ ਨੂੰ ਮੁੜ ਇੱਥੇ ਲਿਆਉਣ ਲਈ ਸਕ੍ਰੌਲ ਕਰਕੇ ਇਸ ਥਾਂ ’ਤੇ ਵਾਪਸ ਆਓ।"
  },
  richText: {
    callouts: { note: "ਨੋਟ", tip: "ਸੁਝਾਅ", warning: "ਚੇਤਾਵਨੀ", danger: "ਮਹੱਤਵਪੂਰਨ" },
    linkToSection: "ਇਸ ਭਾਗ ਦਾ ਲਿੰਕ",
    imageMissing: "ਇਹ ਤਸਵੀਰ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਹੋ ਸਕਦਾ ਹੈ ਇਸ ਦੀ ਫ਼ਾਈਲ ਹਟਾ ਦਿੱਤੀ ਗਈ ਹੋਵੇ ਜਾਂ ਕਿਤੇ ਹੋਰ ਰੱਖ ਦਿੱਤੀ ਗਈ ਹੋਵੇ।",
    table: "ਸਾਰਣੀ",
    seeFootnote: " — ਫ਼ੁੱਟਨੋਟ {index} ਦੇਖੋ",
    footnotes: "ਫ਼ੁੱਟਨੋਟ",
    backToFootnote: "ਪਾਠ ਵਿੱਚ ਫ਼ੁੱਟਨੋਟ {index} ’ਤੇ ਵਾਪਸ ਜਾਓ"
  },
  carousel: {
    turnLeft: "ਕਾਰਡਾਂ ਨੂੰ ਖੱਬੇ ਪਾਸੇ ਘੁਮਾਓ",
    turnRight: "ਕਾਰਡਾਂ ਨੂੰ ਸੱਜੇ ਪਾਸੇ ਘੁਮਾਓ",
    noPicture: "ਇਸ ਕਾਰਡ ਲਈ ਹਾਲੇ ਕੋਈ ਤਸਵੀਰ ਨਹੀਂ ਚੁਣੀ ਗਈ ਹੈ।"
  },
  select: {
    options: "ਵਿਕਲਪ",
    optionsNamed: "{label}: ਵਿਕਲਪ",
    filter: "ਵਿਕਲਪ ਫ਼ਿਲਟਰ ਕਰੋ",
    filterNamed: "{label}: ਵਿਕਲਪ ਫ਼ਿਲਟਰ ਕਰੋ",
    filterPlaceholder: "ਫ਼ਿਲਟਰ ਕਰਨ ਲਈ ਲਿਖੋ",
    noMatches: "ਕੋਈ ਮੇਲ ਨਹੀਂ ਮਿਲਿਆ",
    count: "{count} ਵਿਕਲਪ",
    matching: "{total} ਵਿੱਚੋਂ {count} ਵਿਕਲਪ “{query}” ਨਾਲ ਮੇਲ ਖਾਂਦੇ ਹਨ",
    capped: "{total} ਵਿੱਚੋਂ ਪਹਿਲੇ {shown} ਦਿਖਾਏ ਜਾ ਰਹੇ ਹਨ। ਸੂਚੀ ਛੋਟੀ ਕਰਨ ਲਈ ਲਿਖਦੇ ਰਹੋ।",
    clearSearch: "ਖੋਜ ਸਾਫ਼ ਕਰੋ"
  },
  tagList: {
    more: "+{count} ਹੋਰ"
  },
  listing: {
    pages: "ਪੰਨੇ",
    previous: "ਪਿਛਲਾ",
    next: "ਅਗਲਾ",
    page: "ਪੰਨਾ {page}"
  },
  share: {
    heading: "ਸਾਂਝਾ ਕਰੋ",
    on: "{name} ’ਤੇ ਸਾਂਝਾ ਕਰੋ (ਨਵੀਂ ਟੈਬ ਵਿੱਚ ਖੁੱਲ੍ਹਦਾ ਹੈ)",
    email: "ਈਮੇਲ ਰਾਹੀਂ ਸਾਂਝਾ ਕਰੋ",
    copy: "ਲਿੰਕ ਕਾਪੀ ਕਰੋ",
    copied: "ਲਿੰਕ ਕਾਪੀ ਹੋ ਗਿਆ",
    copyFailed: "ਲਿੰਕ ਕਾਪੀ ਨਹੀਂ ਹੋ ਸਕਿਆ",
    copyFailedText: "ਇਸ ਨੂੰ ਐਡਰੈੱਸ ਬਾਰ ਤੋਂ ਕਾਪੀ ਕਰੋ: {url}",
    native: "ਕਿਸੇ ਐਪ ਰਾਹੀਂ ਸਾਂਝਾ ਕਰੋ"
  },
  lightbox: {
    viewer: "ਪੂਰੀ ਸਕਰੀਨ ’ਤੇ ਤਸਵੀਰਾਂ",
    viewerOf: "{label}: ਪੂਰੀ ਸਕਰੀਨ ’ਤੇ ਤਸਵੀਰਾਂ",
    position: "ਕੁੱਲ {count} ਵਿੱਚੋਂ {n}",
    announce: "ਕੁੱਲ {count} ਵਿੱਚੋਂ ਤਸਵੀਰ {n}",
    close: "ਬੰਦ ਕਰੋ",
    previous: "ਪਿਛਲੀ ਤਸਵੀਰ",
    next: "ਅਗਲੀ ਤਸਵੀਰ"
  },
  retryAfter: {
    seconds: { one: "{count} ਸਕਿੰਟ", other: "{count} ਸਕਿੰਟਾਂ" },
    minutes: { one: "ਲਗਭਗ {count} ਮਿੰਟ", other: "ਲਗਭਗ {count} ਮਿੰਟਾਂ" },
    hours: { one: "ਲਗਭਗ {count} ਘੰਟੇ", other: "ਲਗਭਗ {count} ਘੰਟਿਆਂ" }
  }
};
