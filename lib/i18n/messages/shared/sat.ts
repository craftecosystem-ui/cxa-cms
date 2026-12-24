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
    none: "ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ {singular} ᱵᱟᱹᱱᱩᱜ-ᱟ",
    all: {
      one: "{noun}: {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
      two: "{noun}: ᱥᱟᱱᱟᱢ {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
      other: "{noun}: ᱥᱟᱱᱟᱢ {total} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ"
    },
    range: "{noun}: {total} ᱠᱷᱚᱱ {first}–{last} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ",
    atLeast: "ᱠᱚᱢ ᱠᱷᱚᱱ ᱠᱚᱢ {count}",
    capOmitted: {
      one: "{plural}: ᱱᱳᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜ-ᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      two: "{plural}: ᱱᱳᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜ-ᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      other: "{plural}: ᱱᱳᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜ-ᱟ᱾ {left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾"
    },
    omitted: {
      one: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      two: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
      other: "{left}: ᱟᱨᱦᱚᱸ {omitted} ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ, ᱢᱮᱱᱠᱷᱟᱱ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾"
    },
    capOnly: "{plural}: ᱱᱳᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜ-ᱟ᱾ ᱟᱨᱦᱚᱸ ᱢᱤᱞᱟᱹᱣ ᱟᱠᱟᱱ ᱚᱨᱡᱚ ᱢᱮᱱᱟᱜ-ᱟ, ᱡᱟᱸᱦᱟᱸ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    cut: "{plural}: ᱱᱳᱣᱟ ᱥᱩᱪᱤ ᱫᱚ ᱛᱟᱞᱟ ᱨᱮ ᱜᱮ ᱠᱷᱟᱴᱚ ᱟᱠᱟᱱᱟ᱾ ᱱᱚᱸᱰᱮ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱠᱷᱚᱱ ᱟᱨᱦᱚᱸ ᱵᱟᱹᱲᱛᱤ ᱢᱮᱱᱟᱜ-ᱟ᱾"
  },
  personCard: {
    since: "{from} ᱠᱷᱚᱱ",
    until: "{to} ᱦᱟᱹᱵᱤᱡ",
    interests: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱨᱮᱭᱟᱜ ᱠᱩᱥᱤᱠᱳ"
  },
  hero: {
    pictured: "ᱪᱤᱛᱟᱹᱨ ᱨᱮ",
    plateAlt: "{title}: ᱪᱤᱛᱟᱹᱨᱠᱳ ᱨᱮᱭᱟᱜ ᱥᱟᱠᱟᱢ"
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
    "Stone carving": "ᱫᱷᱤᱨᱤ ᱠᱷᱚᱫᱟᱭ",
    "Stone inlay": "ᱫᱷᱤᱨᱤ ᱡᱚᱲᱟᱣ ᱠᱟᱹᱨᱤ",
    "Other stone crafts": "ᱮᱴᱟᱜ ᱫᱷᱤᱨᱤ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
    "Wooden artwares": "ᱠᱟᱴ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ ᱡᱤᱱᱤᱥ",
    "Wood carving": "ᱠᱟᱴ ᱠᱷᱚᱫᱟᱭ",
    "Wood inlay and marquetry": "ᱠᱟᱴ ᱡᱚᱲᱟᱣ ᱟᱨ ᱢᱟᱨᱠᱮᱴᱨᱤ ᱠᱟᱹᱨᱤ",
    "Wood turning and lacquer ware": "ᱠᱟᱴ ᱜᱷᱩᱨᱟᱹᱣ ᱟᱨ ᱞᱟᱠᱷ ᱨᱚᱝ ᱡᱤᱱᱤᱥ",
    "Wooden furniture": "ᱠᱟᱴ ᱨᱮᱭᱟᱜ ᱯᱷᱚᱨᱱᱤᱪᱟᱨ",
    "Leather footwear": "ᱪᱟᱢᱲᱟ ᱡᱩᱛᱟ",
    "Other leather articles": "ᱮᱴᱟᱜ ᱪᱟᱢᱲᱟ ᱡᱤᱱᱤᱥ",
    "Natural fibre": "ᱥᱤᱨᱡᱚᱱ ᱥᱩᱛᱟᱹᱢ",
    "Cane and bamboo": "ᱵᱮᱛ ᱟᱨ ᱢᱟᱫ",
    "Grass work": "ᱜᱷᱟᱸᱥ ᱠᱟᱹᱨᱤ",
    "Leaf, reed and rattan": "ᱥᱟᱠᱟᱢ, ᱱᱟᱞ ᱟᱨ ᱨᱮᱴᱟᱱ",
    "Terracotta and pottery": "ᱴᱮᱨᱟᱠᱚᱴᱟ ᱟᱨ ᱠᱩᱢᱦᱟᱨ ᱠᱟᱹᱨᱤ",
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
    researchHeading: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱳᱴᱷᱟᱠᱳ",
    researchEmptyTitle: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱳᱴᱷᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    researchEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱳᱴᱷᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    exploreArea: "ᱱᱳᱣᱟ ᱴᱳᱴᱷᱟ ᱧᱮᱞ ᱵᱩᱡᱷᱟᱹᱣ ᱢᱮ",
    peopleEmptyTitle: "{plural}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    peopleEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    projectsEmptyStage: "ᱱᱳᱣᱟ ᱫᱷᱟᱯ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    projectsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    projectsEmptyStageText: "ᱱᱤᱛ ᱱᱳᱣᱟ ᱫᱷᱟᱯ ᱨᱮᱭᱟᱜ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    projectsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    newsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    newsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    eventsEmptyPast: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱞᱟᱦᱟᱨᱮᱭᱟᱜ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    eventsEmptyUpcoming: "ᱱᱤᱛ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱡᱟᱸᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    eventsEmptyPastText: "ᱜᱷᱚᱴᱚᱱᱟ ᱪᱟᱵᱟ ᱛᱟᱭᱚᱢ ᱱᱚᱸᱰᱮ ᱦᱤᱡᱩᱜ-ᱟ᱾",
    eventsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    partnersEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    partnersEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    readMore: "ᱟᱨᱦᱚᱸ ᱯᱟᱲᱦᱟᱣ ᱢᱮ",
    statsSuspended: "ᱱᱳᱣᱟ ᱮᱞᱠᱷᱟᱠᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    pictureMissing: "ᱱᱳᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    chapterPictureMissing: "ᱱᱳᱣᱟ ᱚᱫᱷᱭᱟᱭ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    researchNote: "{matched} ᱠᱷᱚᱱ {shown} ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱴᱳᱴᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    peopleNote: "{plural}: {matched} ᱠᱷᱚᱱ {shown} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    partnersNote: "{matched} ᱠᱷᱚᱱ {shown} ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    opensInNewTab: " (ᱱᱟᱣᱟᱸ ᱴᱮᱵ ᱨᱮ ᱡᱷᱤᱡᱚᱜ-ᱟ)",
    linkUnavailable: "ᱱᱳᱣᱟ ᱡᱚᱱᱚᱲ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱪᱟᱞᱟᱜ ᱠᱟᱱᱟ᱾",
    peopleKinds: {
      all: "ᱦᱚᱲ",
      FACULTY: "ᱥᱮᱹᱪᱮᱹᱫ ᱮᱢᱤᱭᱟᱹᱠᱳ",
      SCIENTIST: "ᱥᱟᱸᱲᱮᱥᱤᱭᱟᱹᱠᱳ",
      RESEARCHER: "ᱠᱷᱚᱱᱫᱽᱨᱚᱱᱫᱽ ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱳ",
      STUDENT: "ᱯᱟᱹᱴᱷᱣᱟᱹᱠᱳ",
      STAFF: "ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱳ",
      VISITOR: "ᱵᱟᱦᱨᱮ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱳ",
      ALUMNUS: "ᱞᱟᱦᱟ ᱨᱮᱱ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱳ",
      DC_HANDICRAFTS: "ᱩᱛᱱᱟᱹᱣ ᱟᱭᱩᱠᱛ (ᱛᱤ ᱠᱟᱹᱨᱤ) ᱨᱮᱭᱟᱜ ᱯᱨᱚᱯᱷᱟᱭᱤᱞᱠᱳ"
    },
    bannerPictureMissing: "ᱱᱳᱣᱟ ᱵᱮᱱᱟᱨ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    stagePictureMissing: "ᱱᱳᱣᱟ ᱫᱷᱟᱯ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    cardPictureMissing: "ᱱᱳᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    railEmpty: "ᱱᱳᱣᱟ ᱯᱟᱱᱛᱮ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱠᱟᱨᱰ ᱵᱟᱝ ᱥᱮᱹᱞᱮᱹᱫ ᱟᱠᱟᱱᱟ᱾",
    railLabel: "{name} — ᱥᱠᱨᱚᱞ ᱫᱟᱲᱮᱭᱟᱜ ᱯᱟᱱᱛᱮ",
    railCardNoTitle: "ᱱᱳᱣᱟ ᱠᱟᱨᱰ ᱨᱮ ᱡᱚᱱᱚᱲ ᱢᱮᱱᱟᱜ-ᱟ ᱢᱮᱱᱠᱷᱟᱱ ᱧᱩᱛᱩᱢ ᱵᱟᱹᱱᱩᱜ-ᱟ, ᱳᱱᱟᱛᱮ ᱱᱳᱣᱟ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    mapUnplaced: {
      one: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱢᱤᱫ ᱴᱷᱟᱸᱣ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ-ᱟ᱾",
      two: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱸᱣ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ-ᱟ᱾",
      other: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱸᱣᱠᱳ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ-ᱟ᱾"
    },
    galleryEmptyAlbums: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    galleryEmptyPictures: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    galleryEmptyAlbumsText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    galleryEmptyPicturesText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    downloadsEmptyCategory: "{category} ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    downloadsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    downloadsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    publicationsEmptyKind: "{kind}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    publicationsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜ-ᱟ",
    publicationsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ᱡᱚᱨᱱᱟᱞ ᱚᱞᱠᱳ",
      CONFERENCE_PAPER: "ᱠᱚᱱᱯᱷᱟᱨᱮᱱᱥ ᱚᱞᱠᱳ",
      BOOK: "ᱯᱩᱛᱷᱤᱠᱳ",
      BOOK_CHAPTER: "ᱯᱩᱛᱷᱤ ᱨᱮᱭᱟᱜ ᱚᱫᱷᱭᱟᱭᱠᱳ",
      PATENT: "ᱯᱮᱴᱮᱱᱴᱠᱳ",
      DATASET: "ᱰᱟᱴᱟᱥᱮᱴᱠᱳ",
      SOFTWARE: "ᱥᱚᱯᱴᱮᱭᱟᱨ",
      PREPRINT: "ᱯᱨᱤᱯᱨᱤᱱᱴᱠᱳ",
      THESIS: "ᱛᱷᱤᱥᱤᱥᱠᱳ",
      REPORT: "ᱨᱤᱯᱳᱨᱴᱠᱳ",
      FLYER: "ᱯᱷᱞᱟᱭᱟᱨᱠᱳ",
      BOOKLET: "ᱦᱩᱰᱤᱧ ᱯᱩᱛᱷᱤᱠᱳ"
    },
    videoMissing: "ᱱᱳᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    steps: {
      open: "ᱱᱤᱛ ᱡᱷᱤᱡᱽ ᱢᱮᱱᱟᱜ-ᱟ",
      closed: "ᱵᱚᱸᱫᱚ",
      coming: "ᱱᱤᱛ ᱦᱚᱸ ᱵᱟᱝ ᱡᱷᱤᱡᱽ ᱟᱠᱟᱱᱟ",
      closingDate: "ᱵᱚᱸᱫᱚ ᱢᱟᱹᱦᱤᱛ:",
      closesIn: "{count} ᱢᱟᱦᱟᱸ ᱛᱟᱭᱚᱢ ᱵᱚᱸᱫᱚᱜ-ᱟ",
      closesTomorrow: "ᱜᱟᱯᱟ ᱵᱚᱸᱫᱚᱜ-ᱟ",
      closesToday: "ᱛᱤᱦᱤᱧ ᱵᱚᱸᱫᱚᱜ-ᱟ",
      passedYesterday: "ᱱᱳᱣᱟ ᱢᱩᱪᱟᱹᱫ ᱢᱟᱹᱦᱤᱛ ᱦᱚᱞᱟ ᱯᱟᱨᱚᱢ ᱮᱱᱟ",
      passedAgo: "ᱱᱳᱣᱟ ᱢᱩᱪᱟᱹᱫ ᱢᱟᱹᱦᱤᱛ {count} ᱢᱟᱦᱟᱸ ᱞᱟᱦᱟ ᱨᱮ ᱯᱟᱨᱚᱢ ᱮᱱᱟ",
      openStep: "ᱱᱳᱣᱟ ᱫᱷᱟᱯ ᱡᱷᱤᱡᱽ ᱢᱮ"
    },
    pillars: {
      bases: "ᱡᱤᱣᱤᱫ ᱥᱟᱸᱧᱪᱟᱣ",
      field: "ᱯᱷᱤᱞᱰ ᱨᱮᱭᱟᱜ ᱨᱮᱠᱟᱸᱰ",
      systems: "ᱵᱩᱫᱷᱤ ᱨᱮᱭᱟᱜ ᱛᱷᱟᱠ"
    },
    pillarLines: {
      bases: "ᱥᱮᱱᱴᱟᱨ ᱨᱮ ᱢᱮᱱᱟᱜ ᱥᱟᱱᱟᱢ ᱡᱤᱱᱤᱥ, ᱠᱟᱹᱢᱤ ᱦᱚᱨᱟ ᱟᱨ ᱱᱚᱢᱩᱱᱟ, ᱥᱟᱡᱟᱣ ᱟᱨ ᱠᱩᱠᱞᱤ ᱫᱟᱲᱮᱭᱟᱜ ᱞᱮᱠᱟ ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      field: "ᱯᱷᱤᱞᱰ ᱠᱟᱹᱢᱤ ᱠᱷᱚᱱ ᱡᱟᱸᱦᱟᱸ ᱦᱤᱡᱩᱜ-ᱟ — ᱳᱱᱟ ᱫᱚ ᱡᱟᱸᱦᱟᱸ ᱴᱷᱟᱸᱣ, ᱛᱤ ᱟᱨ ᱦᱟᱹᱞ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱟᱠᱟᱱᱟ, ᱳᱱᱟ ᱥᱟᱸᱣ ᱥᱩᱪᱤ ᱨᱮ ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      systems: "ᱱᱟᱣᱟᱸ ᱠᱩᱠᱞᱤ ᱨᱮᱭᱟᱜ ᱛᱮᱞᱟ ᱞᱟᱹᱜᱤᱫ ᱨᱮᱠᱟᱸᱰᱠᱳ ᱡᱚᱲᱟᱣ ᱠᱟᱛᱮ ᱥᱟᱱᱟᱢ ᱨᱮᱭᱟᱜ ᱵᱤᱪᱟᱹᱨ ᱤᱫᱤ ᱠᱟᱱ ᱛᱷᱟᱠ᱾"
    },
    fallbackHeadings: {
      DOWNLOADS: "ᱟᱹᱛᱩᱨᱟᱬᱜᱚ",
      EVENT_SHOWCASE: "ᱜᱷᱚᱴᱚᱱᱟᱠᱳ",
      GALLERY: "ᱜᱮᱞᱟᱨᱤ",
      NEWS_SHOWCASE: "ᱠᱷᱚᱵᱚᱨ",
      PARTNER_LOGOS: "ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟᱠᱳ",
      PEOPLE_SHOWCASE: "ᱦᱚᱲ",
      PROJECT_SHOWCASE: "ᱯᱨᱚᱡᱮᱠᱴᱠᱳ",
      PUBLICATION_LIST: "ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤᱠᱳ",
      FAQ: "ᱠᱩᱠᱞᱤ ᱟᱨ ᱛᱮᱞᱟ",
      LINK_GRID: "ᱡᱚᱱᱚᱲ ᱜᱟᱫᱮᱞ",
      PLATFORM_PILLARS: "ᱯᱞᱮᱴᱯᱷᱚᱨᱢ ᱨᱮᱭᱟᱜ ᱠᱷᱩᱴᱟᱹᱠᱳ",
      PROCESS_STEPS: "ᱪᱮᱫ ᱞᱮᱠᱟ ᱵᱮᱱᱟᱣᱚᱜ-ᱟ",
      STATS: "ᱢᱩᱬᱩᱛ ᱮᱞᱠᱷᱟᱠᱳ",
      TIMELINE: "ᱚᱠᱛᱮ ᱥᱩᱪᱤ",
      HORIZONTAL_RAIL: "ᱞᱮᱸᱜᱟ-ᱡᱚᱡᱚᱢ ᱯᱟᱱᱛᱮ",
      ACTION_STEPS: "ᱯᱟᱧᱡᱟ ᱞᱟᱹᱜᱤᱫ ᱫᱷᱟᱯᱠᱳ",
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
    watch: "ᱱᱳᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱧᱮᱞ ᱢᱮ",
    loadsFrom: "ᱱᱳᱣᱟ ᱪᱟᱹᱞᱩ ᱠᱟᱛᱮ {host} ᱠᱷᱚᱱ ᱯᱞᱮᱭᱟᱨ ᱞᱳᱰᱚᱜ-ᱟ᱾",
    unavailable: "ᱱᱳᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾",
    stopDocked: "{title} ᱵᱚᱸᱫᱚ ᱠᱟᱛᱮ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱬᱮ ᱨᱮᱭᱟᱜ ᱯᱞᱮᱭᱟᱨ ᱵᱚᱸᱫᱚ ᱢᱮ",
    captions: "ᱥᱟᱵᱴᱟᱭᱴᱮᱞ",
    cannotPlay: "ᱱᱳᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱳᱣᱟ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮ ᱵᱟᱝ ᱪᱟᱹᱞᱩᱜ-ᱟ᱾",
    downloadInstead: "ᱳᱱᱟ ᱵᱚᱫᱚᱞ ᱨᱮ ᱨᱮᱫ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱢᱮ",
    speed: "ᱥᱯᱤᱰ",
    normalSpeed: "ᱥᱟᱫᱷᱟᱨᱚᱱ",
    openFile: "ᱵᱷᱤᱰᱤᱭᱳ ᱨᱮᱫ ᱡᱷᱤᱡᱽ ᱢᱮ",
    docked: "ᱱᱳᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱬᱮ ᱨᱮ ᱪᱟᱹᱞᱩ ᱠᱟᱱᱟ᱾ ᱫᱚᱦᱲᱟ ᱱᱚᱸᱰᱮ ᱟᱹᱜᱩ ᱞᱟᱹᱜᱤᱫ ᱥᱠᱨᱚᱞ ᱠᱟᱛᱮ ᱳᱱᱟ ᱴᱷᱮᱱ ᱨᱩᱣᱟᱹᱲ ᱢᱮ᱾"
  },
  richText: {
    callouts: { note: "ᱧᱮᱛᱮᱞ", tip: "ᱩᱯᱟᱹᱭ", warning: "ᱥᱚᱱᱛᱚᱨ", danger: "ᱞᱟᱹᱠᱛᱤ" },
    linkToSection: "ᱱᱳᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱨᱮᱭᱟᱜ ᱡᱚᱱᱚᱲ",
    imageMissing: "ᱱᱳᱣᱟ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱵᱟᱹᱱᱩᱜ-ᱟ᱾ ᱳᱱᱟ ᱨᱮᱭᱟᱜ ᱨᱮᱫ ᱫᱚ ᱩᱪᱟᱹᱲ ᱥᱮᱹ ᱚᱪᱚᱜ ᱦᱳᱭ ᱫᱟᱲᱮᱭᱟᱜ-ᱟ᱾",
    table: "ᱴᱮᱵᱚᱞ",
    seeFootnote: " — ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱧᱮᱞ ᱢᱮ",
    footnotes: "ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞᱠᱳ",
    backToFootnote: "ᱚᱞ ᱨᱮ ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱛᱮ ᱨᱩᱣᱟᱹᱲ ᱢᱮ"
  },
  carousel: {
    turnLeft: "ᱠᱮᱨᱳᱥᱮᱞ ᱞᱮᱸᱜᱟ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    turnRight: "ᱠᱮᱨᱳᱥᱮᱞ ᱡᱚᱡᱚᱢ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    noPicture: "ᱱᱳᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱸᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾"
  },
  select: {
    options: "ᱵᱟᱪᱷᱟᱣᱠᱳ",
    optionsNamed: "{label}: ᱵᱟᱪᱷᱟᱣᱠᱳ",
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
