import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const sat: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title}: ᱢᱩᱬᱩᱛ ᱪᱤᱛᱟᱹᱨ"
  },
  breadcrumbs: {
    label: "ᱥᱟᱦᱴᱟ ᱦᱚᱨᱟ"
  },
  resultSummary: {
    none: "ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ {singular} ᱵᱟᱹᱱᱩᱜᱼᱟ",
    all: {
      one: "{noun}: {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
      two: "{noun}: ᱥᱟᱱᱟᱢ {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
      other: "{noun}: ᱥᱟᱱᱟᱢ {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ"
    },
    range: "{noun}: {total} ᱠᱷᱚᱱ {first}–{last} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
    atLeast: "ᱠᱚᱢ ᱠᱷᱚᱱ ᱠᱚᱢ {count}",
    capOmitted: {
      one: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜᱼᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, " +
      "ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      two: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜᱼᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, " +
      "ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      other: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜᱼᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, " +
      "ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾"
    },
    omitted: {
      one: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      two: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      other: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾"
    },
    capOnly: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜᱼᱟ᱾ ᱟᱨᱦᱚᱸ ᱢᱤᱞᱟᱹᱣ ᱟᱠᱟᱱ ᱚᱨᱡᱚ ᱢᱮᱱᱟᱜᱼᱟ, ᱡᱟᱸᱦᱟᱸ " +
    "ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    cut: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱫᱚ ᱛᱟᱞᱟ ᱨᱮ ᱜᱮ ᱠᱷᱟᱴᱚ ᱟᱠᱟᱱᱟ᱾ ᱱᱚᱸᱰᱮ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱠᱷᱚᱱ ᱟᱨᱦᱚᱸ ᱵᱟᱹᱲᱛᱤ ᱢᱮᱱᱟᱜᱼᱟ᱾"
  },
  personCard: {
    since: "{from} ᱠᱷᱚᱱ",
    until: "{to} ᱦᱟᱹᱵᱤᱡ",
    interests: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱨᱮᱭᱟᱜ ᱠᱩᱥᱤᱠᱚ"
  },
  hero: {
    pictured: "ᱪᱤᱛᱟᱹᱨ ᱨᱮ",
    plateAlt: "{title}: ᱪᱤᱛᱟᱹᱨᱠᱚ ᱨᱮᱭᱟᱜ ᱥᱟᱠᱟᱢ"
  },
  sheets: {
    "Textile-based crafts": "ᱠᱟᱯᱲᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Metal crafts": "ᱫᱷᱟᱛᱩ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Stone crafts": "ᱫᱷᱤᱨᱤ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Wood crafts": "ᱠᱟᱴ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Leather crafts": "ᱪᱟᱢᱲᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Natural fibre and grass crafts": "ᱥᱤᱨᱡᱚᱱ ᱥᱩᱛᱟᱹᱢ ᱟᱨ ᱜᱷᱟᱸᱥ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Mud-based crafts": "ᱦᱟᱥᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Paper crafts": "ᱠᱟᱜᱚᱡᱽ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Miscellaneous crafts": "ᱮᱴᱟᱜ ᱮᱴᱟᱜ ᱠᱟᱹᱨᱤ",
    Embroidery: "ᱥᱩᱡᱤ ᱠᱟᱹᱨᱤ",
    "Hand block printing": "ᱛᱤ ᱛᱮ ᱵᱞᱚᱠ ᱪᱷᱟᱯᱟ",
    "Carpets, rugs and durries": "ᱜᱟᱞᱤᱪᱟ, ᱦᱩᱰᱤᱧ ᱜᱟᱞᱤᱪᱟ ᱟᱨ ᱫᱚᱨᱤ",
    "Other textile-based crafts": "ᱮᱴᱟᱜ ᱠᱟᱯᱲᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    Silver: "ᱨᱩᱯᱟ",
    Gold: "ᱥᱚᱱᱟ",
    Bronze: "ᱠᱟᱸᱥᱟ",
    Brass: "ᱯᱤᱛᱚᱞ",
    Iron: "ᱢᱮᱬᱦᱮᱫ",
    Copper: "ᱛᱟᱢᱟ",
    "Other metal crafts": "ᱮᱴᱟᱜ ᱫᱷᱟᱛᱩ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Stone carving": "ᱫᱷᱤᱨᱤ ᱠᱷᱳᱫᱟᱭ",
    "Stone inlay": "ᱫᱷᱤᱨᱤ ᱡᱚᱲᱟᱣ ᱠᱟᱹᱨᱤ",
    "Other stone crafts": "ᱮᱴᱟᱜ ᱫᱷᱤᱨᱤ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Wooden artwares": "ᱠᱟᱴ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ ᱡᱤᱱᱤᱥ",
    "Wood carving": "ᱠᱟᱴ ᱠᱷᱳᱫᱟᱭ",
    "Wood inlay and marquetry": "ᱠᱟᱴ ᱡᱚᱲᱟᱣ ᱟᱨ ᱢᱟᱨᱠᱮᱴᱨᱤ ᱠᱟᱹᱨᱤ",
    "Wood turning and lacquer ware": "ᱠᱟᱴ ᱜᱷᱩᱨᱟᱹᱣ ᱟᱨ ᱞᱟᱠᱷ ᱨᱚᱝ ᱡᱤᱱᱤᱥ",
    "Wooden furniture": "ᱠᱟᱴ ᱨᱮᱭᱟᱜ ᱯᱷᱚᱨᱱᱤᱪᱟᱨ",
    "Leather footwear": "ᱪᱟᱢᱲᱟ ᱡᱩᱛᱟ",
    "Other leather articles": "ᱮᱴᱟᱜ ᱪᱟᱢᱲᱟ ᱡᱤᱱᱤᱥ",
    "Natural fibre": "ᱥᱤᱨᱡᱚᱱ ᱥᱩᱛᱟᱹᱢ",
    "Cane and bamboo": "ᱵᱮᱛ ᱟᱨ ᱢᱟᱫ",
    "Grass work": "ᱜᱷᱟᱸᱥ ᱠᱟᱹᱨᱤ",
    "Leaf, reed and rattan": "ᱥᱟᱠᱟᱢ, ᱱᱟᱞ ᱟᱨ ᱨᱮᱴᱟᱱ",
    "Terracotta and pottery": "ᱴᱮᱨᱟᱠᱳᱴᱟ ᱟᱨ ᱠᱩᱢᱦᱟᱨ ᱠᱟᱹᱨᱤ",
    "Other mud-based crafts": "ᱮᱴᱟᱜ ᱦᱟᱥᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Folk painting": "ᱞᱳᱠ ᱪᱤᱛᱟᱹᱨ",
    Jewellery: "ᱜᱟᱦᱱᱟ",
    "Bone, horn and shell": "ᱡᱟᱝ, ᱫᱮᱨᱮᱝ ᱟᱨ ᱥᱤᱯᱤ",
    "Lac and wax": "ᱞᱟᱠᱷ ᱟᱨ ᱢᱚᱢ",
    "Figurines and toys": "ᱢᱩᱨᱛᱤ ᱟᱨ ᱠᱷᱮᱞ ᱡᱤᱱᱤᱥ",
    "Musical instruments": "ᱵᱟᱡᱟ",
    "Glass and beads": "ᱠᱟᱸᱪ ᱟᱨ ᱜᱩᱴᱤ"
  },
  blocks: {
    researchHeading: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱚᱴᱷᱟᱠᱚ",
    researchEmptyTitle: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱚᱴᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    researchEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱚᱴᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    exploreArea: "ᱱᱚᱣᱟ ᱴᱚᱴᱷᱟ ᱧᱮᱞ ᱵᱩᱡᱷᱟᱹᱣ ᱢᱮ",
    peopleEmptyTitle: "{plural}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    peopleEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    projectsEmptyStage: "ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    projectsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    projectsEmptyStageText: "ᱱᱤᱛ ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱨᱮᱭᱟᱜ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    projectsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    newsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    newsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    eventsEmptyPast: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱞᱟᱦᱟᱨᱮᱭᱟᱜ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    eventsEmptyUpcoming: "ᱱᱤᱛ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱡᱟᱸᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    eventsEmptyPastText: "ᱜᱷᱚᱴᱚᱱᱟ ᱪᱟᱵᱟ ᱛᱟᱭᱚᱢ ᱱᱚᱸᱰᱮ ᱦᱤᱡᱩᱜᱼᱟ᱾",
    eventsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    partnersEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    partnersEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    readMore: "ᱟᱨᱦᱚᱸ ᱯᱟᱲᱦᱟᱣ ᱢᱮ",
    statsSuspended: "ᱱᱚᱣᱟ ᱮᱞᱠᱷᱟᱠᱚ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    pictureMissing: "ᱱᱚᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    chapterPictureMissing: "ᱱᱚᱣᱟ ᱚᱫᱷᱭᱟᱭ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    researchNote: "{matched} ᱠᱷᱚᱱ {shown} ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱚᱴᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    peopleNote: "{plural}: {matched} ᱠᱷᱚᱱ {shown} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    partnersNote: "{matched} ᱠᱷᱚᱱ {shown} ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    opensInNewTab: " (ᱱᱟᱣᱟᱸ ᱴᱮᱵ ᱨᱮ ᱡᱷᱤᱡᱚᱜᱼᱟ)",
    linkUnavailable: "ᱱᱚᱣᱟ ᱡᱚᱱᱚᱲ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱪᱟᱞᱟᱜ ᱠᱟᱱᱟ᱾",
    peopleKinds: {
      all: "ᱦᱚᱲ",
      FACULTY: "ᱥᱮᱹᱪᱮᱹᱫ ᱮᱢᱤᱭᱟᱹᱠᱚ",
      SCIENTIST: "ᱥᱟᱸᱲᱮᱥᱤᱭᱟᱹᱠᱚ",
      RESEARCHER: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱚ",
      STUDENT: "ᱯᱟᱹᱴᱷᱣᱟᱹᱠᱚ",
      STAFF: "ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱚ",
      VISITOR: "ᱵᱟᱦᱨᱮ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱚ",
      ALUMNUS: "ᱞᱟᱦᱟ ᱨᱮᱱ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱚ",
      DC_HANDICRAFTS: "ᱩᱛᱱᱟᱹᱣ ᱟᱭᱩᱠᱛ (ᱛᱤ ᱠᱟᱹᱨᱤ) ᱨᱮᱭᱟᱜ ᱯᱨᱚᱯᱷᱟᱭᱤᱞᱠᱚ"
    },
    bannerPictureMissing: "ᱱᱚᱣᱟ ᱵᱮᱱᱟᱨ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    stagePictureMissing: "ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    cardPictureMissing: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    railEmpty: "ᱱᱚᱣᱟ ᱯᱟᱱᱛᱮ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱠᱟᱨᱰ ᱵᱟᱝ ᱥᱮᱹᱞᱮᱹᱫ ᱟᱠᱟᱱᱟ᱾",
    railLabel: "{name} — ᱥᱠᱨᱚᱞ ᱫᱟᱲᱮᱭᱟᱜ ᱯᱟᱱᱛᱮ",
    railCardNoTitle: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱨᱮ ᱡᱚᱱᱚᱲ ᱢᱮᱱᱟᱜᱼᱟ ᱢᱮᱱᱠᱷᱟᱱ ᱧᱩᱛᱩᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ, ᱚᱱᱟᱛᱮ ᱱᱚᱣᱟ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    mapUnplaced: {
      one: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱢᱤᱫ ᱴᱷᱟᱸᱣ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾",
      two: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱸᱣ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾",
      other: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱸᱣᱠᱚ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾"
    },
    galleryEmptyAlbums: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    galleryEmptyPictures: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    galleryEmptyAlbumsText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    galleryEmptyPicturesText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    downloadsEmptyCategory: "{category} ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    downloadsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    downloadsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    publicationsEmptyKind: "{kind}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    publicationsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    publicationsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ᱡᱚᱨᱱᱟᱞ ᱚᱞᱠᱚ",
      CONFERENCE_PAPER: "ᱠᱚᱱᱯᱷᱟᱨᱮᱱᱥ ᱚᱞᱠᱚ",
      BOOK: "ᱯᱩᱛᱷᱤᱠᱚ",
      BOOK_CHAPTER: "ᱯᱩᱛᱷᱤ ᱨᱮᱭᱟᱜ ᱚᱫᱷᱭᱟᱭᱠᱚ",
      PATENT: "ᱯᱮᱴᱮᱱᱴᱠᱚ",
      DATASET: "ᱰᱟᱴᱟᱥᱮᱴᱠᱚ",
      SOFTWARE: "ᱥᱚᱯᱴᱮᱭᱟᱨ",
      PREPRINT: "ᱯᱨᱤᱯᱨᱤᱱᱴᱠᱚ",
      THESIS: "ᱛᱷᱤᱥᱤᱥᱠᱚ",
      REPORT: "ᱨᱤᱯᱳᱨᱴᱠᱚ",
      FLYER: "ᱯᱷᱞᱟᱭᱟᱨᱠᱚ",
      BOOKLET: "ᱦᱩᱰᱤᱧ ᱯᱩᱛᱷᱤᱠᱚ"
    },
    videoMissing: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    steps: {
      open: "ᱱᱤᱛ ᱡᱷᱤᱡᱽ ᱢᱮᱱᱟᱜᱼᱟ",
      closed: "ᱵᱚᱸᱫᱚ",
      coming: "ᱱᱤᱛ ᱦᱚᱸ ᱵᱟᱝ ᱡᱷᱤᱡᱽ ᱟᱠᱟᱱᱟ",
      closingDate: "ᱵᱚᱸᱫᱚ ᱢᱟᱹᱦᱤᱛ:",
      closesIn: "{count} ᱢᱟᱦᱟᱸ ᱛᱟᱭᱚᱢ ᱵᱚᱸᱫᱚᱜᱼᱟ",
      closesTomorrow: "ᱜᱟᱯᱟ ᱵᱚᱸᱫᱚᱜᱼᱟ",
      closesToday: "ᱛᱤᱦᱤᱧ ᱵᱚᱸᱫᱚᱜᱼᱟ",
      passedYesterday: "ᱱᱚᱣᱟ ᱢᱩᱪᱟᱹᱫ ᱢᱟᱹᱦᱤᱛ ᱦᱚᱞᱟ ᱯᱟᱨᱚᱢ ᱮᱱᱟ",
      passedAgo: "ᱱᱚᱣᱟ ᱢᱩᱪᱟᱹᱫ ᱢᱟᱹᱦᱤᱛ {count} ᱢᱟᱦᱟᱸ ᱞᱟᱦᱟ ᱨᱮ ᱯᱟᱨᱚᱢ ᱮᱱᱟ",
      openStep: "ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱡᱷᱤᱡᱽ ᱢᱮ"
    },
    pillars: {
      bases: "ᱡᱤᱣᱤᱫ ᱥᱟᱸᱧᱪᱟᱣ",
      field: "ᱯᱷᱤᱞᱰ ᱨᱮᱭᱟᱜ ᱨᱮᱠᱟᱸᱰ",
      systems: "ᱵᱩᱫᱷᱤ ᱨᱮᱭᱟᱜ ᱛᱷᱟᱠ"
    },
    pillarLines: {
      bases: "ᱥᱮᱱᱴᱟᱨ ᱨᱮ ᱢᱮᱱᱟᱜ ᱥᱟᱱᱟᱢ ᱡᱤᱱᱤᱥ, ᱠᱟᱹᱢᱤ ᱦᱚᱨᱟ ᱟᱨ ᱱᱚᱢᱩᱱᱟ, ᱥᱟᱡᱟᱣ ᱟᱨ ᱠᱩᱠᱞᱤ ᱫᱟᱲᱮᱭᱟᱜ ᱞᱮᱠᱟ ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      field: "ᱯᱷᱤᱞᱰ ᱠᱟᱹᱢᱤ ᱠᱷᱚᱱ ᱡᱟᱸᱦᱟᱸ ᱦᱤᱡᱩᱜᱼᱟ — ᱚᱱᱟ ᱫᱚ ᱡᱟᱸᱦᱟᱸ ᱴᱷᱟᱸᱣ, ᱛᱤ ᱟᱨ ᱦᱟᱹᱞ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱟᱠᱟᱱᱟ, ᱚᱱᱟ ᱥᱟᱸᱣ ᱥᱩᱪᱤ " +
      "ᱨᱮ ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      systems: "ᱱᱟᱣᱟᱸ ᱠᱩᱠᱞᱤ ᱨᱮᱭᱟᱜ ᱛᱮᱞᱟ ᱞᱟᱹᱜᱤᱫ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱡᱚᱲᱟᱣ ᱠᱟᱛᱮ ᱥᱟᱱᱟᱢ ᱨᱮᱭᱟᱜ ᱵᱤᱪᱟᱹᱨ ᱤᱫᱤ ᱠᱟᱱ ᱛᱷᱟᱠ᱾"
    },
    fallbackHeadings: {
      DOWNLOADS: "ᱟᱹᱛᱩᱨᱟᱬᱜᱚ",
      EVENT_SHOWCASE: "ᱜᱷᱚᱴᱚᱱᱟᱠᱚ",
      GALLERY: "ᱜᱮᱞᱟᱨᱤ",
      NEWS_SHOWCASE: "ᱠᱷᱚᱵᱚᱨ",
      PARTNER_LOGOS: "ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟᱠᱚ",
      PEOPLE_SHOWCASE: "ᱦᱚᱲ",
      PROJECT_SHOWCASE: "ᱯᱨᱚᱡᱮᱠᱴᱠᱚ",
      PUBLICATION_LIST: "ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤᱠᱚ",
      FAQ: "ᱠᱩᱠᱞᱤ ᱟᱨ ᱛᱮᱞᱟ",
      LINK_GRID: "ᱡᱚᱱᱚᱲ ᱜᱟᱫᱮᱞ",
      PLATFORM_PILLARS: "ᱯᱞᱮᱴᱯᱷᱚᱨᱢ ᱨᱮᱭᱟᱜ ᱠᱷᱩᱴᱟᱹᱠᱚ",
      PROCESS_STEPS: "ᱪᱮᱫ ᱞᱮᱠᱟ ᱵᱮᱱᱟᱣᱚᱜᱼᱟ",
      STATS: "ᱢᱩᱬᱩᱛ ᱮᱞᱠᱷᱟᱠᱚ",
      TIMELINE: "ᱚᱠᱛᱮ ᱥᱩᱪᱤ",
      HORIZONTAL_RAIL: "ᱞᱮᱸᱜᱟ-ᱡᱚᱡᱚᱢ ᱯᱟᱱᱛᱮ",
      ACTION_STEPS: "ᱯᱟᱧᱡᱟ ᱞᱟᱹᱜᱤᱫ ᱫᱷᱟᱯᱠᱚ",
      FEATURE_GRID: "ᱵᱤᱥᱮᱥ ᱜᱩᱱ ᱜᱟᱫᱮᱞ"
    },
    timelineLabel: "{heading} — ᱚᱠᱛᱮ ᱥᱩᱪᱤ",
    chapterOf: "ᱚᱫᱷᱭᱟᱭ {index}, ᱥᱟᱱᱟᱢ {total} ᱠᱷᱚᱱ"
  },
  indiaMap: {
    crafts: { one: "{count} ᱠᱟᱹᱨᱤ", two: "{count} ᱠᱟᱹᱨᱤ", other: "{count} ᱠᱟᱹᱨᱤ" },
    including: ", {name} ᱥᱟᱸᱣ",
    contactSheet: "ᱪᱤᱛᱟᱹᱨ ᱥᱟᱠᱟᱢ: {title}"
  },
  video: {
    untitled: "ᱵᱷᱤᱰᱤᱭᱳ",
    frameUntitled: "ᱥᱟᱦᱴᱟ ᱨᱮ ᱥᱮᱹᱞᱮᱹᱫ ᱢᱤᱰᱤᱭᱟ",
    play: "ᱪᱟᱹᱞᱩ ᱢᱮ: ",
    watch: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱧᱮᱞ ᱢᱮ",
    loadsFrom: "ᱱᱚᱣᱟ ᱪᱟᱹᱞᱩ ᱠᱟᱛᱮ {host} ᱠᱷᱚᱱ ᱯᱞᱮᱭᱟᱨ ᱞᱳᱰᱚᱜᱼᱟ᱾",
    unavailable: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    stopDocked: "{title} ᱵᱚᱸᱫᱚ ᱠᱟᱛᱮ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱬᱮ ᱨᱮᱭᱟᱜ ᱯᱞᱮᱭᱟᱨ ᱵᱚᱸᱫᱚ ᱢᱮ",
    captions: "ᱥᱟᱵᱴᱟᱭᱴᱮᱞ",
    cannotPlay: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱚᱣᱟ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮ ᱵᱟᱝ ᱪᱟᱹᱞᱩᱜᱼᱟ᱾",
    downloadInstead: "ᱚᱱᱟ ᱵᱚᱫᱚᱞ ᱨᱮ ᱨᱮᱫ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱢᱮ",
    speed: "ᱥᱯᱤᱰ",
    normalSpeed: "ᱥᱟᱫᱷᱟᱨᱚᱱ",
    openFile: "ᱵᱷᱤᱰᱤᱭᱳ ᱨᱮᱫ ᱡᱷᱤᱡᱽ ᱢᱮ",
    docked: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱬᱮ ᱨᱮ ᱪᱟᱹᱞᱩ ᱠᱟᱱᱟ᱾ ᱫᱚᱦᱲᱟ ᱱᱚᱸᱰᱮ ᱟᱹᱜᱩ ᱞᱟᱹᱜᱤᱫ ᱥᱠᱨᱚᱞ ᱠᱟᱛᱮ ᱚᱱᱟ ᱴᱷᱮᱱ ᱨᱩᱣᱟᱹᱲ " +
    "ᱢᱮ᱾"
  },
  richText: {
    callouts: { note: "ᱧᱮᱛᱮᱞ", tip: "ᱩᱯᱟᱹᱭ", warning: "ᱥᱚᱱᱛᱚᱨ", danger: "ᱞᱟᱹᱠᱛᱤ" },
    linkToSection: "ᱱᱚᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱨᱮᱭᱟᱜ ᱡᱚᱱᱚᱲ",
    imageMissing: "ᱱᱚᱣᱟ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱨᱮᱫ ᱫᱚ ᱩᱪᱟᱹᱲ ᱥᱮᱹ ᱚᱪᱚᱜ ᱦᱩᱭ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾",
    table: "ᱴᱮᱵᱚᱞ",
    seeFootnote: " — ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱧᱮᱞ ᱢᱮ",
    footnotes: "ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞᱠᱚ",
    backToFootnote: "ᱚᱞ ᱨᱮ ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱛᱮ ᱨᱩᱣᱟᱹᱲ ᱢᱮ"
  },
  carousel: {
    turnLeft: "ᱠᱮᱨᱳᱥᱮᱞ ᱞᱮᱸᱜᱟ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    turnRight: "ᱠᱮᱨᱳᱥᱮᱞ ᱡᱚᱡᱚᱢ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    noPicture: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾"
  },
  select: {
    options: "ᱵᱟᱪᱷᱟᱣᱠᱚ",
    optionsNamed: "{label}: ᱵᱟᱪᱷᱟᱣᱠᱚ",
    filter: "ᱵᱟᱪᱷᱟᱣ ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱢᱮ",
    filterNamed: "{label}: ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱢᱮ",
    filterPlaceholder: "ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱞᱟᱹᱜᱤᱫ ᱚᱞ ᱢᱮ",
    noMatches: "ᱡᱟᱸᱦᱟᱸ ᱚᱨᱡᱚ ᱵᱟᱝ ᱧᱟᱢ ᱞᱮᱱᱟ",
    count: "{count} ᱵᱟᱪᱷᱟᱣ",
    matching: "{total} ᱵᱟᱪᱷᱟᱣ ᱠᱷᱚᱱ {count} ᱫᱚ {query} ᱥᱟᱸᱣ ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ",
    capped: "{total} ᱠᱷᱚᱱ ᱯᱟᱹᱦᱤᱞ {shown} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾ ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱞᱟᱹᱜᱤᱫ ᱟᱨᱦᱚᱸ ᱚᱞ ᱢᱮ᱾",
    clearSearch: "ᱥᱮᱸᱫᱽᱨᱟ ᱜᱮᱫ ᱜᱤᱰᱤ ᱢᱮ"
  },
  tagList: {
    more: "+{count} ᱟᱨᱦᱚᱸ"
  }
};
