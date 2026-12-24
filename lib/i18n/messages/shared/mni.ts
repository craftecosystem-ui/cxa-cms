import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const mni: Translation<typeof en> = {
  pageHero: {
    coverAlt: "ꯀꯚꯔꯒꯤ ꯃꯃꯤ: {title}"
  },
  breadcrumbs: {
    label: "ꯂꯃꯥꯢꯒꯤ ꯂꯝꯕꯤ"
  },
  resultSummary: {
    none: "ꯎꯠꯅꯕꯥ {singular} ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ",
    all: { one: "ꯎꯠꯂꯤ — {noun}: {total}", other: "ꯄꯨꯝꯅꯃꯛ ꯎꯠꯂꯤ — {noun}: ꯄꯨꯝꯅꯃꯛꯇꯥ {total}" },
    range: "{noun}: {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {first}–{last} ꯎꯠꯂꯤ",
    atLeast: "ꯈ꯭ꯋꯥꯢꯗꯒꯤ ꯍꯟꯊꯕꯗꯥ {count}",
    capOmitted: {
      one: "ꯄꯔꯦꯡ ꯑꯁꯤꯗꯥ {plural} {cap} ꯐꯥꯑꯣꯕꯥ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ {left}: ꯃꯥꯟꯅꯕꯥ ꯑꯍꯦꯟꯕꯥ {omitted} ꯎꯠꯇꯦ꯫",
      other: "ꯄꯔꯦꯡ ꯑꯁꯤꯗꯥ {plural} {cap} ꯐꯥꯑꯣꯕꯥ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ {left}: ꯃꯥꯟꯅꯕꯥ ꯑꯍꯦꯟꯕꯥ {omitted} ꯎꯠꯇꯦ꯫"
    },
    omitted: {
      one: "{left}: ꯃꯥꯟꯅꯕꯥ ꯑꯍꯦꯟꯕꯥ {omitted} ꯎꯠꯇꯦ꯫",
      other: "{left}: ꯃꯥꯟꯅꯕꯥ ꯑꯍꯦꯟꯕꯥ {omitted} ꯎꯠꯇꯦ꯫"
    },
    capOnly: "ꯄꯔꯦꯡ ꯑꯁꯤꯗꯥ {plural} {cap} ꯐꯥꯑꯣꯕꯥ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ ꯎꯠꯇꯕꯥ ꯃꯥꯟꯅꯕꯥ ꯑꯍꯦꯟꯕꯥ ꯂꯩꯔꯤ꯫",
    cut: "ꯄꯔꯦꯡ ꯑꯁꯤ ꯃꯌꯥꯢꯗꯥ ꯂꯦꯞꯈꯤ꯫ ꯃꯐꯝ ꯑꯁꯤꯗꯥ ꯎꯠꯂꯤꯕꯗꯒꯤ ꯍꯦꯟꯅꯥ {plural} ꯂꯩ꯫"
  },
  personCard: {
    since: "{from}ꯗꯒꯤ",
    until: "{to} ꯐꯥꯑꯣꯕꯥ",
    interests: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯍꯤꯔꯝꯁꯤꯡ"
  },
  hero: {
    pictured: "ꯃꯃꯤꯗꯥ",
    plateAlt: "ꯐꯣꯇꯣꯁꯤꯡꯒꯤ ꯄ꯭ꯂꯦꯠ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ꯐꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Metal crafts": "ꯃꯦꯇꯦꯜꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Stone crafts": "ꯅꯨꯡꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Wood crafts": "ꯎꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Leather crafts": "ꯂꯦꯗꯔꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Natural fibre and grass crafts": "ꯃꯍꯧꯁꯥꯒꯤ ꯐꯥꯢꯕꯔ ꯑꯃꯁꯨꯡ ꯅꯥꯄꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Mud-based crafts": "ꯂꯩꯃꯥꯢꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Paper crafts": "ꯆꯦꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Miscellaneous crafts": "ꯃꯈꯜ ꯀꯌꯥꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    Embroidery: "ꯑꯦꯝꯕ꯭ꯔꯣꯢꯗꯔꯤ",
    "Hand block printing": "ꯈꯨꯠꯅꯥ ꯕ꯭ꯂꯣꯛ ꯄ꯭ꯔꯤꯟꯇꯤꯡ ꯇꯧꯕꯥ",
    "Carpets, rugs and durries": "ꯀꯥꯔꯄꯦꯠ, ꯔꯒ ꯑꯃꯁꯨꯡ ꯗꯔꯤ",
    "Other textile-based crafts": "ꯑꯇꯣꯞꯄꯥ ꯐꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    Silver: "ꯂꯨꯄꯥ",
    Gold: "ꯁꯅꯥ",
    Bronze: "ꯕ꯭ꯔꯣꯟꯖ",
    Brass: "ꯕ꯭ꯔꯥꯁ",
    Iron: "ꯌꯣꯠ",
    Copper: "ꯀꯣꯔꯤ",
    "Other metal crafts": "ꯑꯇꯣꯞꯄꯥ ꯃꯦꯇꯦꯜꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Stone carving": "ꯅꯨꯡꯗꯥ ꯀꯥꯔꯚꯤꯡ",
    "Stone inlay": "ꯅꯨꯡꯒꯤ ꯏꯟꯂꯦ",
    "Other stone crafts": "ꯑꯇꯣꯞꯄꯥ ꯅꯨꯡꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Wooden artwares": "ꯎꯒꯤ ꯑꯥꯔꯠ ꯄꯣꯠꯁꯤꯡ",
    "Wood carving": "ꯎꯗꯥ ꯀꯥꯔꯚꯤꯡ",
    "Wood inlay and marquetry": "ꯎꯒꯤ ꯏꯟꯂꯦ ꯑꯃꯁꯨꯡ ꯃꯥꯔꯀꯦꯇ꯭ꯔꯤ",
    "Wood turning and lacquer ware": "ꯎ ꯇꯔꯅꯤꯡ ꯑꯃꯁꯨꯡ ꯂꯦꯀꯔꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Wooden furniture": "ꯎꯒꯤ ꯐꯔꯅꯤꯆꯔ",
    "Leather footwear": "ꯂꯦꯗꯔꯒꯤ ꯈꯣꯡꯎꯞ",
    "Other leather articles": "ꯑꯇꯣꯞꯄꯥ ꯂꯦꯗꯔꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Natural fibre": "ꯃꯍꯧꯁꯥꯒꯤ ꯐꯥꯢꯕꯔ",
    "Cane and bamboo": "ꯀꯦꯟ ꯑꯃꯁꯨꯡ ꯋꯥ",
    "Grass work": "ꯅꯥꯄꯤꯒꯤ ꯊꯕꯛ",
    "Leaf, reed and rattan": "ꯃꯅꯥ, ꯔꯤꯗ ꯑꯃꯁꯨꯡ ꯔꯦꯇꯟ",
    "Terracotta and pottery": "ꯇꯦꯔꯥꯀꯣꯇꯥ ꯑꯃꯁꯨꯡ ꯆꯐꯨ ꯁꯦꯝꯕꯥ",
    "Other mud-based crafts": "ꯑꯇꯣꯞꯄꯥ ꯂꯩꯃꯥꯢꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ",
    "Folk painting": "ꯃꯤꯌꯥꯝꯒꯤ ꯃꯃꯤ ꯌꯦꯛꯄꯥ",
    Jewellery: "ꯖꯨꯌꯦꯂꯔꯤ",
    "Bone, horn and shell": "ꯁꯔꯨ, ꯍꯣꯔꯟ ꯑꯃꯁꯨꯡ ꯁꯦꯜ",
    "Lac and wax": "ꯂꯦꯛ ꯑꯃꯁꯨꯡ ꯋꯦꯛꯁ",
    "Figurines and toys": "ꯑꯄꯤꯛꯄꯥ ꯃꯨꯔꯇꯤꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯁꯥꯟꯅꯕꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Musical instruments": "ꯏꯁꯩꯒꯤ ꯈꯨꯠꯂꯥꯢꯁꯤꯡ",
    "Glass and beads": "ꯒ꯭ꯂꯥꯁ ꯑꯃꯁꯨꯡ ꯕꯤꯗꯁꯤꯡ"
  },
  blocks: {
    researchHeading: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝꯁꯤꯡ",
    researchEmptyTitle: "ꯎꯠꯅꯕꯥ ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    researchEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    exploreArea: "ꯂꯝ ꯑꯁꯤ ꯌꯦꯡꯁꯤꯟꯕꯤꯌꯨ",
    peopleEmptyTitle: "{plural}: ꯎꯠꯅꯕꯥ ꯀꯅꯥꯁꯨ ꯂꯩꯇ꯭ꯔꯤ",
    peopleEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯃꯤꯑꯣꯢ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    projectsEmptyStage: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯗꯥ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    projectsEmpty: "ꯎꯠꯅꯕꯥ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    projectsEmptyStageText: "ꯍꯧꯖꯤꯛ ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯗꯥ ꯎꯠꯅꯕꯥ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    projectsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    newsEmpty: "ꯎꯠꯅꯕꯥ ꯄꯥꯎ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    newsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯄꯥꯎ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    eventsEmptyPast: "ꯎꯠꯅꯕꯥ ꯃꯃꯥꯡꯒꯤ ꯊꯧꯔꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    eventsEmptyUpcoming: "ꯍꯧꯖꯤꯛꯇꯗꯤ ꯂꯥꯛꯀꯗꯕꯥ ꯊꯧꯔꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ",
    eventsEmptyPastText: "ꯊꯧꯔꯝꯁꯤꯡ ꯂꯣꯢꯔꯕꯥ ꯃꯇꯨꯡꯗꯥ ꯃꯐꯝ ꯑꯁꯤꯗꯥ ꯂꯥꯛꯀꯅꯤ꯫",
    eventsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯊꯧꯔꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    partnersEmpty: "ꯎꯠꯅꯕꯥ ꯄꯨꯟꯅꯥ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕꯥ ꯀꯥꯡꯂꯨꯞ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    partnersEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯄꯨꯟꯅꯥ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕꯥ ꯀꯥꯡꯂꯨꯞ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    readMore: "ꯍꯦꯟꯅꯥ ꯄꯥꯕꯤꯌꯨ",
    statsSuspended: "ꯃꯁꯤꯡ ꯑꯁꯤꯁꯤꯡ ꯍꯧꯖꯤꯛ ꯎꯠꯇꯦ꯫",
    pictureMissing: "ꯁꯔꯨꯛ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯈꯟꯈꯤꯕꯥ ꯃꯃꯤ ꯑꯗꯨ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    chapterPictureMissing: "ꯆꯦꯞꯇꯔ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇꯥ ꯈꯟꯗ꯭ꯔꯤ꯫",
    researchNote: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    peopleNote: "{plural}: {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    partnersNote: "ꯄꯨꯟꯅꯥ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕꯥ ꯀꯥꯡꯂꯨꯞ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    opensInNewTab: " (ꯑꯅꯧꯕꯥ ꯇꯦꯕ ꯑꯃꯗꯥ ꯍꯥꯡꯗꯣꯛꯀꯅꯤ)",
    linkUnavailable: "ꯂꯤꯉ꯭ꯛ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    peopleKinds: {
      all: "ꯃꯤꯑꯣꯢꯁꯤꯡ",
      FACULTY: "ꯑꯣꯖꯥꯁꯤꯡ",
      SCIENTIST: "ꯁꯥꯢꯟꯇꯤꯁ꯭ꯠꯁꯤꯡ",
      RESEARCHER: "ꯊꯤꯖꯤꯟꯕꯥ ꯃꯤꯑꯣꯢꯁꯤꯡ",
      STUDENT: "ꯃꯍꯩꯔꯣꯢꯁꯤꯡ",
      STAFF: "ꯁ꯭ꯇꯥꯐꯁꯤꯡ",
      VISITOR: "ꯚꯤꯖꯤꯇꯔꯁꯤꯡ",
      ALUMNUS: "ꯃꯃꯥꯡꯒꯤ ꯃꯤꯑꯣꯢꯁꯤꯡ",
      DC_HANDICRAFTS: "ꯗꯤꯚꯦꯂꯞꯃꯦꯟꯠ ꯀꯃꯤꯁꯅꯔ (ꯍꯦꯟꯗꯤꯀ꯭ꯔꯥꯐ꯭ꯠꯁ)ꯒꯤ ꯄ꯭ꯔꯣꯐꯥꯢꯜꯁꯤꯡ"
    },
    bannerPictureMissing: "ꯕꯦꯅꯔ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇꯥ ꯈꯟꯗ꯭ꯔꯤ꯫",
    stagePictureMissing: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇꯥ ꯈꯟꯗ꯭ꯔꯤ꯫",
    cardPictureMissing: "ꯀꯥꯔꯗ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯈꯟꯈꯤꯕꯥ ꯐꯣꯇꯣ ꯑꯗꯨ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    railEmpty: "ꯂꯥꯢꯟ ꯑꯁꯤꯗꯥ ꯀꯥꯔꯗ ꯑꯃꯠꯇꯥ ꯍꯥꯄꯆꯤꯟꯗ꯭ꯔꯤ꯫",
    railLabel: "{name} — ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯇꯧꯕꯥ ꯌꯥꯕꯥ ꯀꯥꯔꯗꯀꯤ ꯂꯥꯢꯟ",
    railCardNoTitle: "ꯀꯥꯔꯗ ꯑꯁꯤꯗꯥ ꯂꯤꯉ꯭ꯛ ꯂꯩ ꯑꯗꯨꯕꯨ ꯃꯃꯤꯡ ꯂꯩꯇꯦ, ꯃꯔꯝ ꯑꯗꯨꯅꯥ ꯃꯁꯤ ꯂꯤꯉ꯭ꯛ ꯑꯣꯢꯅꯥ ꯎꯠꯇꯦ꯫",
    mapUnplaced: {
      one: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ {count} ꯃꯦꯞꯇꯥ ꯎꯠꯇꯕꯥ ꯃꯐꯝ ꯑꯃꯗꯒꯤ ꯂꯥꯛꯂꯤ꯫",
      other: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ {count} ꯃꯦꯞꯇꯥ ꯎꯠꯇꯕꯥ ꯃꯐꯝꯁꯤꯡꯗꯒꯤ ꯂꯥꯛꯂꯤ꯫"
    },
    galleryEmptyAlbums: "ꯎꯠꯅꯕꯥ ꯑꯦꯜꯕꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    galleryEmptyPictures: "ꯎꯠꯅꯕꯥ ꯃꯃꯤ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    galleryEmptyAlbumsText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯑꯦꯜꯕꯝ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    galleryEmptyPicturesText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯃꯃꯤ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    downloadsEmptyCategory: "{category}: ꯐꯥꯢꯜ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    downloadsEmpty: "ꯗꯥꯎꯟꯂꯣꯗ ꯇꯧꯅꯕꯥ ꯐꯥꯢꯜ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    downloadsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯐꯥꯢꯜ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    publicationsEmptyKind: "{kind}: ꯎꯠꯅꯕꯥ ꯀꯔꯤꯁꯨ ꯂꯩꯇ꯭ꯔꯤ",
    publicationsEmpty: "ꯎꯠꯅꯕꯥ ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟ ꯑꯃꯠꯇꯥ ꯂꯩꯇ꯭ꯔꯤ",
    publicationsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕꯥ ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟ ꯑꯃꯠꯇꯥ ꯂꯩꯇꯦ꯫",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ꯖꯔꯅꯦꯜꯒꯤ ꯑꯥꯔꯇꯤꯀꯜꯁꯤꯡ",
      CONFERENCE_PAPER: "ꯀꯟꯐꯔꯦꯟꯁꯀꯤ ꯄꯦꯄꯔꯁꯤꯡ",
      BOOK: "ꯂꯥꯢꯔꯤꯛꯁꯤꯡ",
      BOOK_CHAPTER: "ꯂꯥꯢꯔꯤꯛꯀꯤ ꯆꯦꯞꯇꯔꯁꯤꯡ",
      PATENT: "ꯄꯦꯇꯦꯟꯠꯁꯤꯡ",
      DATASET: "ꯗꯦꯇꯥꯁꯦꯠꯁꯤꯡ",
      SOFTWARE: "ꯁꯣꯐꯠꯋꯦꯌꯥꯔ",
      PREPRINT: "ꯄ꯭ꯔꯤꯄ꯭ꯔꯤꯟꯠꯁꯤꯡ",
      THESIS: "ꯊꯤꯁꯤꯁꯁꯤꯡ",
      REPORT: "ꯔꯤꯄꯣꯔꯠꯁꯤꯡ",
      FLYER: "ꯐ꯭ꯂꯥꯢꯌꯔꯁꯤꯡ",
      BOOKLET: "ꯕꯨꯛꯂꯦꯠꯁꯤꯡ"
    },
    videoMissing: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    steps: {
      open: "ꯍꯧꯖꯤꯛ ꯍꯥꯡꯗꯣꯛꯂꯤ",
      closed: "ꯊꯤꯡꯂꯦ",
      coming: "ꯍꯧꯖꯤꯛ ꯐꯥꯑꯣꯕꯥ ꯍꯥꯡꯗꯣꯛꯇ꯭ꯔꯤ",
      closingDate: "ꯊꯤꯡꯒꯗꯕꯥ ꯇꯥꯡ:",
      closesIn: "ꯅꯨꯃꯤꯠ {count}ꯒꯤ ꯃꯅꯨꯡꯗꯥ ꯊꯤꯡꯒꯅꯤ",
      closesTomorrow: "ꯍꯌꯦꯡ ꯊꯤꯡꯒꯅꯤ",
      closesToday: "ꯉꯁꯤ ꯊꯤꯡꯒꯅꯤ",
      passedYesterday: "ꯂꯣꯢꯁꯤꯟꯕꯒꯤ ꯃꯇꯝ ꯑꯁꯤ ꯉꯔꯥꯡ ꯂꯣꯢꯔꯦ",
      passedAgo: "ꯂꯣꯢꯁꯤꯟꯕꯒꯤ ꯃꯇꯝ ꯑꯁꯤ ꯅꯨꯃꯤꯠ {count}ꯒꯤ ꯃꯃꯥꯡꯗꯥ ꯂꯣꯢꯔꯦ",
      openStep: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤ ꯍꯥꯡꯗꯣꯛꯄꯤꯌꯨ"
    },
    pillars: {
      bases: "ꯍꯤꯡꯂꯤꯕꯥ ꯈꯣꯝꯖꯤꯟꯕꯥ",
      field: "ꯐꯤꯜꯗꯀꯤ ꯔꯦꯀꯣꯔꯗ",
      systems: "ꯂꯧꯁꯤꯡꯒꯤ ꯊꯥꯛ"
    },
    pillarLines: {
      bases: "ꯀꯦꯟꯗ꯭ꯔꯗꯥ ꯂꯩꯕꯥ ꯄꯣꯠꯂꯝ, ꯇꯦꯛꯅꯤꯛ ꯑꯃꯁꯨꯡ ꯃꯌꯦꯛ ꯈꯨꯗꯤꯡꯃꯛ, ꯁꯦꯝꯖꯤꯟ ꯁꯥꯖꯤꯟ ꯂꯩꯅꯥ ꯑꯃꯁꯨꯡ ꯊꯤꯕꯥ ꯌꯥꯕꯥ ꯃꯑꯣꯡꯗꯥ ꯊꯝꯂꯤ꯫",
      field: "ꯐꯤꯜꯗꯀꯤ ꯊꯕꯛꯅꯥ ꯄꯨꯔꯛꯄꯥ ꯄꯣꯠꯁꯤꯡ — ꯃꯈꯣꯢ ꯂꯥꯛꯄꯥ ꯃꯐꯝ, ꯈꯨꯠ ꯑꯃꯁꯨꯡ ꯐꯤꯚꯝꯒꯥ ꯂꯣꯢꯅꯅꯥ ꯀꯦꯇꯦꯂꯣꯒ ꯇꯧꯔꯦ꯫",
      systems: "ꯄꯨꯝꯅꯃꯛꯀꯤ ꯃꯊꯛꯇꯥ ꯋꯥꯈꯜ ꯇꯥꯕꯥ ꯊꯥꯛ, ꯑꯅꯧꯕꯥ ꯋꯥꯍꯪꯁꯤꯡꯒꯤ ꯄꯥꯎꯈꯨꯝ ꯄꯤꯅꯕꯥ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯄꯨꯟꯁꯤꯟꯂꯤ꯫"
    },
    fallbackHeadings: {
      DOWNLOADS: "ꯗꯥꯎꯟꯂꯣꯗꯁꯤꯡ",
      EVENT_SHOWCASE: "ꯊꯧꯔꯝꯁꯤꯡ",
      GALLERY: "ꯒꯦꯂꯔꯤ",
      NEWS_SHOWCASE: "ꯄꯥꯎꯁꯤꯡ",
      PARTNER_LOGOS: "ꯄꯨꯟꯅꯥ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕꯥ ꯀꯥꯡꯂꯨꯞꯁꯤꯡ",
      PEOPLE_SHOWCASE: "ꯃꯤꯑꯣꯢꯁꯤꯡ",
      PROJECT_SHOWCASE: "ꯄ꯭ꯔꯣꯖꯦꯛꯇꯁꯤꯡ",
      PUBLICATION_LIST: "ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟꯁꯤꯡ",
      FAQ: "ꯋꯥꯍꯪ ꯑꯃꯁꯨꯡ ꯄꯥꯎꯈꯨꯝ",
      LINK_GRID: "ꯂꯤꯉ꯭ꯛꯁꯤꯡ",
      PLATFORM_PILLARS: "ꯄ꯭ꯂꯦꯠꯐꯣꯔꯝꯒꯤ ꯌꯨꯝꯊꯣꯡꯁꯤꯡ",
      PROCESS_STEPS: "ꯃꯁꯤ ꯀꯔꯝꯅꯥ ꯁꯦꯝꯕꯒꯦ",
      STATS: "ꯃꯔꯨꯑꯣꯢꯕꯥ ꯃꯁꯤꯡꯁꯤꯡ",
      TIMELINE: "ꯇꯥꯢꯃꯂꯥꯢꯟ",
      HORIZONTAL_RAIL: "ꯀꯥꯔꯗꯀꯤ ꯂꯥꯢꯟ",
      ACTION_STEPS: "ꯃꯇꯨꯡ ꯏꯟꯒꯗꯕꯥ ꯈꯣꯡꯊꯥꯡꯁꯤꯡ",
      FEATURE_GRID: "ꯃꯔꯨꯑꯣꯢꯕꯥ ꯃꯒꯨꯟꯁꯤꯡ"
    },
    timelineLabel: "{heading} — ꯇꯥꯢꯃꯂꯥꯢꯟ",
    chapterOf: "ꯆꯦꯞꯇꯔ {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯆꯦꯞꯇꯔ {index}"
  },
  indiaMap: {
    crafts: { one: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ {count}", other: "ꯈꯨꯠꯁꯥ ꯍꯩꯕꯥ {count}" },
    including: ", ꯃꯁꯤꯗꯥ {name}ꯁꯨ ꯌꯥꯎꯏ",
    contactSheet: "ꯀꯟꯇꯦꯛ ꯁꯤꯠ: {title}"
  },
  video: {
    untitled: "ꯚꯤꯗꯤꯑꯣ",
    frameUntitled: "ꯍꯥꯄꯆꯤꯟꯂꯕꯥ ꯃꯤꯗꯤꯌꯥ",
    play: "ꯆꯠꯍꯟꯕꯤꯌꯨ: ",
    watch: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯌꯦꯡꯕꯤꯌꯨ",
    loadsFrom: "ꯃꯁꯤ ꯆꯠꯍꯟꯕꯗꯥ {host}ꯗꯒꯤ ꯄ꯭ꯂꯦꯌꯔ ꯂꯣꯗ ꯇꯧꯏ꯫",
    unavailable: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    stopDocked: "ꯊꯤꯡꯕꯤꯌꯨ: {title} — ꯑꯃꯁꯨꯡ ꯃꯀꯣꯟꯗꯥ ꯂꯩꯕꯥ ꯄ꯭ꯂꯦꯌꯔ ꯊꯤꯡꯖꯤꯟꯕꯤꯌꯨ",
    captions: "ꯀꯦꯞꯁꯟꯁꯤꯡ",
    cannotPlay: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯕ꯭ꯔꯥꯎꯖꯔ ꯑꯁꯤꯗꯥ ꯆꯠꯍꯟꯕꯥ ꯉꯝꯗꯦ꯫",
    downloadInstead: "ꯃꯗꯨꯒꯤ ꯃꯍꯨꯠꯇꯥ ꯐꯥꯢꯜ ꯑꯗꯨ ꯗꯥꯎꯟꯂꯣꯗ ꯇꯧꯕꯤꯌꯨ",
    speed: "ꯁ꯭ꯄꯤꯗ",
    normalSpeed: "ꯅꯣꯔꯃꯦꯜ",
    openFile: "ꯚꯤꯗꯤꯑꯣ ꯐꯥꯢꯜ ꯑꯗꯨ ꯍꯥꯡꯗꯣꯛꯄꯤꯌꯨ",
    docked: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯁ꯭ꯀ꯭ꯔꯤꯟꯒꯤ ꯃꯀꯣꯟꯗꯥ ꯆꯠꯂꯤ꯫ ꯃꯁꯤ ꯃꯐꯝ ꯑꯁꯤꯗꯥ ꯑꯃꯨꯛ ꯍꯟꯅꯥ ꯊꯝꯅꯕꯥ ꯃꯗꯨꯗꯥ ꯍꯟꯅꯥ ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯇꯧꯕꯤꯌꯨ꯫"
  },
  richText: {
    callouts: { note: "ꯅꯣꯠ", tip: "ꯄꯥꯎꯇꯥꯛ", warning: "ꯆꯦꯛꯁꯤꯟꯕꯥ", danger: "ꯃꯔꯨꯑꯣꯢꯕꯥ" },
    linkToSection: "ꯁꯔꯨꯛ ꯑꯁꯤꯒꯤ ꯂꯤꯉ꯭ꯛ",
    imageMissing: "ꯃꯃꯤ ꯑꯁꯤ ꯐꯪꯗꯦ꯫ ꯃꯁꯤꯒꯤ ꯐꯥꯢꯜ ꯑꯗꯨ ꯂꯦꯡꯍꯟꯂꯕꯥ ꯅꯠꯇ꯭ꯔꯒꯥ ꯂꯧꯊꯣꯛꯂꯕꯥ ꯌꯥꯢ꯫",
    table: "ꯇꯦꯕꯜ",
    seeFootnote: " — ꯐꯨꯠꯅꯣꯠ {index} ꯌꯦꯡꯕꯤꯌꯨ",
    footnotes: "ꯐꯨꯠꯅꯣꯠꯁꯤꯡ",
    backToFootnote: "ꯋꯥꯍꯩꯗꯥ ꯂꯩꯕꯥ ꯐꯨꯠꯅꯣꯠ {index}ꯗꯥ ꯍꯜꯂꯛꯄꯤꯌꯨ"
  },
  carousel: {
    turnLeft: "ꯀꯦꯔꯣꯁꯦꯜ ꯑꯁꯤ ꯃꯃꯥꯡꯗꯥ ꯀꯣꯢꯍꯟꯕꯤꯌꯨ",
    turnRight: "ꯀꯦꯔꯣꯁꯦꯜ ꯑꯁꯤ ꯃꯊꯪꯗꯥ ꯀꯣꯢꯍꯟꯕꯤꯌꯨ",
    noPicture: "ꯀꯥꯔꯗ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇꯥ ꯈꯟꯗ꯭ꯔꯤ꯫"
  },
  select: {
    options: "ꯑꯣꯄꯁꯟꯁꯤꯡ",
    optionsNamed: "{label}: ꯑꯣꯄꯁꯟꯁꯤꯡ",
    filter: "ꯑꯣꯄꯁꯟꯁꯤꯡ ꯐꯤꯜꯇꯔ ꯇꯧꯕꯤꯌꯨ",
    filterNamed: "{label}: ꯐꯤꯜꯇꯔ ꯇꯧꯕꯤꯌꯨ",
    filterPlaceholder: "ꯐꯤꯜꯇꯔ ꯇꯧꯅꯕꯥ ꯇꯥꯢꯞ ꯇꯧꯕꯤꯌꯨ",
    noMatches: "ꯃꯥꯟꯅꯕꯥ ꯀꯔꯤꯁꯨ ꯂꯩꯇꯦ",
    count: "ꯑꯣꯄꯁꯟ {count}",
    matching: "ꯑꯣꯄꯁꯟ {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {count} “{query}”ꯒꯥ ꯃꯥꯟꯅꯩ",
    capped: "{total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯑꯍꯥꯟꯕꯥ {shown} ꯎꯠꯂꯤ꯫ ꯄꯔꯦꯡ ꯑꯁꯤ ꯍꯟꯊꯍꯟꯅꯕꯥ ꯃꯈꯥ ꯆꯠꯊꯗꯨꯅꯥ ꯇꯥꯢꯞ ꯇꯧꯕꯤꯌꯨ꯫",
    clearSearch: "ꯊꯤꯕꯥ ꯂꯧꯊꯣꯛꯄꯤꯌꯨ"
  },
  tagList: {
    more: "+{count} ꯍꯦꯟꯅꯥ"
  }
};
