import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const sat: Translation<typeof en> = {
  pageHero: {
    coverAlt: "{title}: ᱢᱩᱬᱩᱛ ᱪᱤᱛᱟᱹᱨ"
  },
  breadcrumbs: {
    label: "ᱥᱟᱦᱴᱟ ᱦᱚᱨᱟ"
  },
  toolbar: {
    time: "ᱚᱠᱛᱮ",
    anyTime: "ᱡᱟᱦᱟᱸ ᱦᱚᱸ ᱚᱠᱛᱮ",
    from: "ᱛᱤᱦᱤᱧ ᱠᱷᱚᱱ",
    to: "ᱛᱤᱦᱤᱧ ᱦᱟᱹᱵᱤᱡ",
    apply: "ᱵᱮᱵᱷᱟᱨ ᱢᱮ",
    filters: "ᱠᱷᱟᱴᱚᱠᱚ"
  },
  resultSummary: {
    none: "ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ {singular} ᱵᱟᱹᱱᱩᱜᱼᱟ",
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
    capOnly: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱨᱮ ᱵᱟᱹᱲᱛᱤ ᱠᱷᱚᱱ ᱵᱟᱹᱲᱛᱤ {cap} ᱩᱫᱩᱜᱚᱜᱼᱟ᱾ ᱟᱨᱦᱚᱸ ᱢᱤᱞᱟᱹᱣ ᱟᱠᱟᱱ ᱚᱨᱡᱚ ᱢᱮᱱᱟᱜᱼᱟ, ᱡᱟᱦᱟᱸ ᱵᱟᱝ " +
    "ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    cut: "{plural}: ᱱᱚᱣᱟ ᱥᱩᱪᱤ ᱫᱚ ᱛᱟᱞᱟ ᱨᱮ ᱜᱮ ᱠᱷᱟᱴᱚ ᱟᱠᱟᱱᱟ᱾ ᱱᱚᱸᱰᱮ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱠᱷᱚᱱ ᱟᱨᱦᱚᱸ ᱵᱟᱹᱲᱛᱤ ᱢᱮᱱᱟᱜᱼᱟ᱾"
  },
  personCard: {
    since: "{from} ᱠᱷᱚᱱ",
    until: "{to} ᱦᱟᱹᱵᱤᱡ",
    interests: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱨᱮᱭᱟᱜ ᱠᱩᱥᱤᱠᱚ"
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
  craftImages: {
    bandhani: {
      title: "ᱵᱟᱸᱫᱷᱱᱤ ᱛᱚᱞ ᱨᱚᱝ ᱠᱟᱹᱨᱤ",
      region: "ᱜᱩᱡᱽᱨᱟᱛ ᱟᱨ ᱨᱟᱡᱚᱥᱛᱷᱟᱱ"
    },
    bidriware: {
      title: "ᱵᱤᱫᱽᱨᱤ ᱡᱚᱲᱟᱣ ᱠᱟᱹᱨᱤ",
      region: "ᱵᱤᱫᱟᱨ, ᱠᱚᱨᱱᱟᱴᱚᱠ"
    },
    "block-print": {
      title: "ᱛᱤ ᱛᱮ ᱵᱞᱚᱠ ᱪᱷᱟᱯᱟ",
      region: "ᱵᱟᱜᱽᱨᱩ ᱟᱨ ᱥᱟᱝᱜᱟᱱᱮᱨ, ᱨᱟᱡᱚᱥᱛᱷᱟᱱ"
    },
    "blue-pottery": {
      title: "ᱞᱤᱞ ᱠᱩᱢᱦᱟᱨ ᱠᱟᱹᱨᱤ",
      region: "ᱡᱚᱭᱯᱩᱨ, ᱨᱟᱡᱚᱥᱛᱷᱟᱱ"
    },
    "brass-casting": {
      title: "ᱯᱤᱛᱚᱞ ᱟᱨ ᱠᱟᱸᱥᱟ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱨᱤ",
      region: "ᱢᱚᱨᱟᱫᱟᱵᱟᱫᱽ, ᱩᱛᱛᱚᱨ ᱯᱨᱚᱫᱮᱥ"
    },
    channapatna: {
      title: "ᱪᱚᱱᱱᱟᱯᱟᱴᱱᱟ ᱞᱟᱠᱷ ᱨᱚᱝ ᱠᱷᱮᱞ ᱡᱤᱱᱤᱥ",
      region: "ᱪᱚᱱᱱᱟᱯᱟᱴᱱᱟ, ᱠᱚᱨᱱᱟᱴᱚᱠ"
    },
    chikankari: {
      title: "ᱪᱤᱠᱟᱱᱠᱟᱨᱤ ᱥᱩᱡᱤ ᱠᱟᱹᱨᱤ",
      region: "ᱞᱚᱠᱷᱱᱚᱣ, ᱩᱛᱛᱚᱨ ᱯᱨᱚᱫᱮᱥ"
    },
    dhokra: {
      title: "ᱰᱷᱳᱠᱨᱟ ᱞᱚᱥᱴ-ᱣᱮᱠᱥ ᱠᱟᱥᱴᱤᱝ",
      region: "ᱵᱟᱥᱛᱟᱨ, ᱪᱷᱚᱛᱛᱤᱥᱜᱚᱲ"
    },
    handloom: {
      title: "ᱦᱮᱱᱰᱞᱩᱢ ᱛᱮᱧ ᱠᱟᱹᱢᱤ",
      region: "ᱠᱟᱸᱪᱤᱯᱩᱨᱚᱢ, ᱛᱟᱢᱤᱞᱱᱟᱰᱩ"
    },
    "harappan-carnelian": {
      title: "ᱦᱚᱲᱚᱯᱯᱟ ᱠᱟᱨᱱᱮᱞᱤᱭᱟᱱ ᱜᱩᱴᱤ",
      region: "ᱥᱤᱱᱫᱷᱩ ᱥᱚᱥᱱᱚᱜ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱢᱤ ᱴᱷᱟᱶᱠᱚ, ᱩᱨ ᱨᱮ ᱧᱟᱢ ᱟᱠᱟᱱ"
    },
    jaali: {
      title: "ᱫᱷᱤᱨᱤ ᱡᱟᱞᱤ ᱯᱚᱨᱫᱟ",
      region: "ᱨᱟᱡᱚᱥᱛᱷᱟᱱ ᱟᱨ ᱜᱩᱡᱽᱨᱟᱛ"
    },
    kalamkari: {
      title: "ᱠᱚᱞᱟᱢᱠᱟᱨᱤ ᱛᱤ ᱛᱮ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱥᱨᱤᱠᱟᱞᱟᱦᱚᱥᱛᱤ, ᱟᱱᱫᱷᱨᱚ ᱯᱨᱚᱫᱮᱥ"
    },
    kantha: {
      title: "ᱠᱟᱸᱛᱷᱟ ᱥᱤᱞᱟᱹᱭ ᱠᱟᱹᱢᱤ",
      region: "ᱵᱟᱝᱞᱟ"
    },
    "khurja-pottery": {
      title: "ᱠᱷᱩᱨᱡᱟ ᱜᱞᱮᱡᱽᱰ ᱠᱩᱢᱦᱟᱨ ᱠᱟᱹᱨᱤ",
      region: "ᱠᱷᱩᱨᱡᱟ, ᱩᱛᱛᱚᱨ ᱯᱨᱚᱫᱮᱥ"
    },
    kolam: {
      title: "ᱠᱚᱞᱟᱢ ᱚᱛ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱛᱟᱢᱤᱞᱱᱟᱰᱩ"
    },
    "krishnanagar-clay": {
      title: "ᱠᱨᱤᱥᱱᱚᱱᱚᱜᱚᱨ ᱦᱟᱥᱟ ᱢᱩᱨᱛᱤ",
      region: "ᱜᱷᱩᱨᱱᱤ, ᱠᱨᱤᱥᱱᱚᱱᱚᱜᱚᱨ, ᱯᱚᱥᱪᱤᱢᱤ ᱵᱟᱝᱜᱟᱞ"
    },
    madhubani: {
      title: "ᱢᱚᱫᱷᱩᱵᱚᱱᱤ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱢᱤᱛᱷᱤᱞᱟ, ᱵᱤᱦᱟᱨ"
    },
    "mahabalipuram-sculpture": {
      title: "ᱜᱨᱟᱱᱟᱭᱤᱴ ᱢᱩᱨᱛᱤ ᱨᱮᱭᱟᱜ ᱠᱟᱹᱢᱤ ᱴᱷᱟᱶ",
      region: "ᱢᱚᱦᱟᱵᱚᱞᱤᱯᱩᱨᱚᱢ, ᱛᱟᱢᱤᱞᱱᱟᱰᱩ"
    },
    "nartiang-monoliths": {
      title: "ᱱᱟᱨᱛᱤᱭᱟᱝ ᱨᱮᱭᱟᱜ ᱛᱤᱸᱜᱩ ᱟᱠᱟᱱ ᱫᱷᱤᱨᱤᱠᱚ",
      region: "ᱯᱟᱪᱷᱮ ᱡᱚᱭᱚᱱᱛᱤᱭᱟ ᱵᱩᱨᱩ, ᱢᱮᱜᱷᱟᱞᱚᱭ"
    },
    "papier-mache": {
      title: "ᱯᱮᱯᱤᱭᱟᱨ-ᱢᱟᱪᱮ ᱠᱚᱞᱚᱢ ᱵᱟᱠᱥᱟ",
      region: "ᱠᱟᱥᱢᱤᱨ"
    },
    pashmina: {
      title: "ᱯᱟᱥᱢᱤᱱᱟ ᱛᱤ ᱛᱮ ᱛᱮᱧ ᱠᱟᱹᱢᱤ",
      region: "ᱥᱨᱤᱱᱚᱜᱚᱨ, ᱠᱟᱥᱢᱤᱨ"
    },
    patola: {
      title: "ᱯᱚᱴᱳᱞᱟ ᱰᱚᱵᱚᱞ ᱛᱚᱞ ᱨᱚᱝ ᱛᱮᱧ ᱠᱟᱹᱢᱤ",
      region: "ᱯᱟᱴᱟᱱ, ᱜᱩᱡᱽᱨᱟᱛ"
    },
    pattachitra: {
      title: "ᱯᱚᱴᱚᱪᱤᱛᱽᱨᱚ ᱥᱠᱨᱚᱞ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱨᱟᱜᱷᱩᱨᱟᱡᱽᱯᱩᱨ, ᱳᱲᱤᱥᱟ"
    },
    phulkari: {
      title: "ᱯᱷᱩᱞᱠᱟᱨᱤ ᱥᱩᱡᱤ ᱠᱟᱹᱨᱤ",
      region: "ᱯᱟᱸᱡᱟᱵᱽ"
    },
    pichwai: {
      title: "ᱯᱤᱪᱣᱟᱭ ᱢᱚᱱᱫᱤᱨ ᱠᱟᱯᱲᱟ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱱᱟᱛᱷᱫᱽᱣᱟᱨᱟ, ᱨᱟᱡᱚᱥᱛᱷᱟᱱ"
    },
    terracotta: {
      title: "ᱢᱚᱱᱫᱤᱨ ᱨᱮᱭᱟᱜ ᱴᱮᱨᱟᱠᱳᱴᱟ ᱠᱟᱹᱢᱤ",
      region: "ᱵᱤᱥᱱᱩᱯᱩᱨ, ᱯᱚᱥᱪᱤᱢᱤ ᱵᱟᱝᱜᱟᱞ"
    },
    thanjavur: {
      title: "ᱛᱚᱸᱡᱟᱵᱩᱨ ᱥᱚᱱᱟ ᱥᱟᱡᱟᱣ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱛᱚᱸᱡᱟᱵᱩᱨ, ᱛᱟᱢᱤᱞᱱᱟᱰᱩ"
    },
    warli: {
      title: "ᱣᱟᱨᱞᱤ ᱵᱷᱤᱛ ᱪᱤᱛᱟᱹᱨ",
      region: "ᱯᱟᱞᱜᱷᱟᱨ, ᱢᱚᱦᱟᱨᱟᱥᱴᱨᱚ"
    },
    "wood-carving": {
      title: "ᱠᱟᱴ ᱠᱷᱳᱫᱟᱭ",
      region: "ᱳᱲᱤᱥᱟ"
    },
    zardozi: {
      title: "ᱡᱟᱨᱫᱳᱡᱤ ᱫᱷᱟᱛᱩ ᱥᱩᱡᱤ ᱠᱟᱹᱨᱤ",
      region: "ᱦᱟᱭᱫᱨᱟᱵᱟᱫᱽ, ᱛᱮᱞᱚᱝᱜᱟᱱᱟ"
    }
  },
  blocks: {
    researchHeading: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱴᱚᱴᱷᱟᱠᱚ",
    researchEmptyTitle: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱴᱚᱴᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    researchEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱴᱚᱴᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    exploreArea: "ᱱᱚᱣᱟ ᱴᱚᱴᱷᱟ ᱧᱮᱞ ᱵᱩᱡᱷᱟᱹᱣ ᱢᱮ",
    peopleEmptyTitle: "{plural}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    peopleEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸᱭ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    projectsEmptyStage: "ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    projectsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    projectsEmptyStageText: "ᱱᱤᱛ ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱨᱮᱭᱟᱜ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    projectsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱯᱨᱚᱡᱮᱠᱴ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    newsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    newsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱠᱷᱚᱵᱚᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    eventsEmptyPast: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱞᱟᱦᱟᱨᱮᱭᱟᱜ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    eventsEmptyUpcoming: "ᱱᱤᱛ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱡᱟᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    eventsEmptyPastText: "ᱜᱷᱚᱴᱚᱱᱟ ᱪᱟᱵᱟ ᱛᱟᱭᱚᱢ ᱱᱚᱸᱰᱮ ᱦᱤᱡᱩᱜᱼᱟ᱾",
    eventsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱜᱷᱚᱴᱚᱱᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    partnersEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    partnersEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    readMore: "ᱟᱨᱦᱚᱸ ᱯᱟᱲᱦᱟᱣ ᱢᱮ",
    statsSuspended: "ᱱᱚᱣᱟ ᱮᱞᱠᱷᱟᱠᱚ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    pictureMissing: "ᱱᱚᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    chapterPictureMissing: "ᱱᱚᱣᱟ ᱚᱫᱷᱭᱟᱭ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    researchNote: "{matched} ᱠᱷᱚᱱ {shown} ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱴᱚᱴᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    peopleNote: "{plural}: {matched} ᱠᱷᱚᱱ {shown} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    partnersNote: "{matched} ᱠᱷᱚᱱ {shown} ᱥᱟᱹᱜᱟᱹᱭ ᱥᱚᱸᱥᱛᱷᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    projectsNote: "{matched} ᱠᱷᱚᱱ {shown} ᱯᱨᱚᱡᱮᱠᱴ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    newsNote: "{matched} ᱠᱷᱚᱱ {shown} ᱠᱷᱚᱵᱚᱨ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    eventsNote: "{matched} ᱠᱷᱚᱱ {shown} ᱜᱷᱚᱴᱚᱱᱟ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    eventsSplit: "{date} ᱨᱮ ᱦᱟᱹᱴᱤᱧ ᱟᱠᱟᱱᱟ: ᱯᱟᱹᱦᱤᱞ ᱡᱟᱦᱟᱸ ᱦᱤᱡᱩᱜ ᱠᱟᱱᱟ, ᱚᱱᱟ ᱛᱟᱭᱚᱢ ᱡᱟᱦᱟᱸ ᱦᱩᱭ ᱪᱟᱵᱟ ᱟᱠᱟᱱᱟ᱾",
    eventsBefore: "{date} ᱞᱟᱦᱟ ᱨᱮ ᱪᱟᱵᱟ ᱟᱠᱟᱱ ᱜᱷᱚᱴᱚᱱᱟᱠᱚ, ᱱᱟᱣᱟ ᱠᱷᱚᱱ ᱢᱟᱨᱮ᱾",
    eventsFrom: "{date} ᱨᱮ ᱥᱮ ᱚᱱᱟ ᱛᱟᱭᱚᱢ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱜᱷᱚᱴᱚᱱᱟᱠᱚ, ᱥᱟᱱᱟᱢ ᱠᱷᱚᱱ ᱞᱚᱜᱚᱱ ᱦᱤᱡᱩᱜ ᱠᱟᱱ ᱯᱟᱹᱦᱤᱞ᱾",
    register: "ᱨᱮᱡᱤᱥᱴᱟᱨ ᱢᱮ",
    registerFor: "ᱨᱮᱡᱤᱥᱴᱟᱨ ᱢᱮ: {title}",
    albumsNote: "{matched} ᱠᱷᱚᱱ {shown} ᱮᱞᱵᱟᱢ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    picturesNote: "{matched} ᱠᱷᱚᱱ {shown} ᱪᱤᱛᱟᱹᱨ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    picturesRail: "{name} — ᱥᱠᱨᱚᱞ ᱫᱟᱲᱮᱭᱟᱜ ᱪᱤᱛᱟᱹᱨᱠᱚ",
    pictureCount: { one: "{count} ᱪᱤᱛᱟᱹᱨ", two: "{count} ᱪᱤᱛᱟᱹᱨ", other: "{count} ᱪᱤᱛᱟᱹᱨ" },
    opensInNewTab: " (ᱱᱟᱣᱟ ᱴᱮᱵ ᱨᱮ ᱡᱷᱤᱡᱚᱜᱼᱟ)",
    linkUnavailable: "ᱱᱚᱣᱟ ᱡᱚᱱᱚᱲ ᱫᱚ ᱱᱤᱛ ᱵᱟᱝ ᱪᱟᱞᱟᱜ ᱠᱟᱱᱟ᱾",
    peopleKinds: {
      all: "ᱦᱚᱲ",
      FACULTY: "ᱢᱟᱪᱮᱛᱠᱚ",
      SCIENTIST: "ᱥᱟᱬᱮᱥᱤᱭᱟᱹᱠᱚ",
      RESEARCHER: "ᱠᱷᱚᱸᱫᱽᱨᱚᱸᱫᱽ ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱚ",
      STUDENT: "ᱯᱟᱹᱴᱷᱣᱟᱹᱠᱚ",
      STAFF: "ᱠᱟᱹᱢᱤᱭᱟᱹᱠᱚ",
      VISITOR: "ᱵᱟᱦᱨᱮ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱚ",
      ALUMNUS: "ᱞᱟᱦᱟ ᱨᱮᱱ ᱨᱟᱹᱥᱤᱭᱟᱹᱠᱚ",
      DC_HANDICRAFTS: "ᱩᱛᱱᱟᱹᱣ ᱟᱭᱩᱠᱛ (ᱛᱤ ᱠᱟᱹᱨᱤ) ᱨᱮᱭᱟᱜ ᱯᱨᱚᱯᱷᱟᱭᱤᱞᱠᱚ"
    },
    bannerPictureMissing: "ᱱᱚᱣᱟ ᱵᱮᱱᱟᱨ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    stagePictureMissing: "ᱱᱚᱣᱟ ᱫᱷᱟᱯ ᱞᱟᱹᱜᱤᱫ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾",
    cardPictureMissing: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    railEmpty: "ᱱᱚᱣᱟ ᱯᱟᱱᱛᱮ ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱠᱟᱨᱰ ᱵᱟᱝ ᱥᱮᱞᱮᱫ ᱟᱠᱟᱱᱟ᱾",
    railLabel: "{name} — ᱥᱠᱨᱚᱞ ᱫᱟᱲᱮᱭᱟᱜ ᱯᱟᱱᱛᱮ",
    railCardNoTitle: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱨᱮ ᱡᱚᱱᱚᱲ ᱢᱮᱱᱟᱜᱼᱟ ᱢᱮᱱᱠᱷᱟᱱ ᱧᱩᱛᱩᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ, ᱚᱱᱟᱛᱮ ᱱᱚᱣᱟ ᱵᱟᱝ ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾",
    mapUnplaced: {
      one: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱢᱤᱫ ᱴᱷᱟᱶ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾",
      two: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱶ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾",
      other: "{count} ᱠᱟᱹᱨᱤ ᱫᱚ ᱱᱚᱠᱥᱟ ᱨᱮ ᱵᱟᱝ ᱩᱫᱩᱜ ᱟᱠᱟᱱ ᱴᱷᱟᱶᱠᱚ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜᱼᱟ᱾"
    },
    galleryEmptyAlbums: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    galleryEmptyPictures: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    galleryEmptyAlbumsText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱮᱞᱵᱟᱢ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    galleryEmptyPicturesText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    downloadsEmptyCategory: "{category} ᱨᱮ ᱱᱤᱛ ᱦᱚᱸ ᱡᱟᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    downloadsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    downloadsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱨᱮᱫ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    publicationsEmptyKind: "{kind}: ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    publicationsEmpty: "ᱱᱤᱛ ᱦᱚᱸ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜᱼᱟ",
    publicationsEmptyText: "ᱱᱤᱛ ᱩᱫᱩᱜ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱪᱷᱟᱯᱟ ᱠᱟᱹᱢᱤ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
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
      bases: "ᱡᱤᱣᱤᱫ ᱥᱟᱧᱪᱟᱣ",
      field: "ᱯᱷᱤᱞᱰ ᱨᱮᱭᱟᱜ ᱨᱮᱠᱟᱸᱰ",
      systems: "ᱵᱩᱫᱷᱤ ᱨᱮᱭᱟᱜ ᱛᱷᱟᱠ"
    },
    pillarLines: {
      bases: "ᱥᱮᱱᱴᱟᱨ ᱨᱮ ᱢᱮᱱᱟᱜ ᱥᱟᱱᱟᱢ ᱡᱤᱱᱤᱥ, ᱠᱟᱹᱢᱤ ᱦᱚᱨᱟ ᱟᱨ ᱱᱚᱢᱩᱱᱟ, ᱥᱟᱡᱟᱣ ᱟᱨ ᱠᱩᱠᱞᱤ ᱫᱟᱲᱮᱭᱟᱜ ᱞᱮᱠᱟ ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      field: "ᱯᱷᱤᱞᱰ ᱠᱟᱹᱢᱤ ᱠᱷᱚᱱ ᱡᱟᱦᱟᱸ ᱦᱤᱡᱩᱜᱼᱟ — ᱚᱱᱟ ᱫᱚ ᱡᱟᱦᱟᱸ ᱴᱷᱟᱶ, ᱛᱤ ᱟᱨ ᱦᱟᱹᱞ ᱠᱷᱚᱱ ᱦᱤᱡᱩᱜ ᱟᱠᱟᱱᱟ, ᱚᱱᱟ ᱥᱟᱶ ᱥᱩᱪᱤ ᱨᱮ " +
      "ᱫᱚᱦᱚ ᱟᱠᱟᱱᱟ᱾",
      systems: "ᱱᱟᱣᱟ ᱠᱩᱠᱞᱤ ᱨᱮᱭᱟᱜ ᱛᱮᱞᱟ ᱞᱟᱹᱜᱤᱫ ᱨᱮᱠᱟᱸᱰᱠᱚ ᱡᱚᱲᱟᱣ ᱠᱟᱛᱮ ᱥᱟᱱᱟᱢ ᱨᱮᱭᱟᱜ ᱵᱤᱪᱟᱹᱨ ᱤᱫᱤ ᱠᱟᱱ ᱛᱷᱟᱠ᱾"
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
    place: "{ordinal}, {name}, {crafts}",
    including: ", {name} ᱥᱟᱶ",
    contactSheet: "ᱪᱤᱛᱟᱹᱨ ᱥᱟᱠᱟᱢ: {title}"
  },
  video: {
    untitled: "ᱵᱷᱤᱰᱤᱭᱳ",
    frameUntitled: "ᱥᱟᱦᱴᱟ ᱨᱮ ᱥᱮᱞᱮᱫ ᱢᱤᱰᱤᱭᱟ",
    play: "ᱪᱟᱹᱞᱩ ᱢᱮ: ",
    watch: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱧᱮᱞ ᱢᱮ",
    loadsFrom: "ᱱᱚᱣᱟ ᱪᱟᱹᱞᱩ ᱠᱟᱛᱮ {host} ᱠᱷᱚᱱ ᱯᱞᱮᱭᱟᱨ ᱞᱳᱰᱚᱜᱼᱟ᱾",
    unavailable: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱤᱛ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾",
    stopDocked: "{title} ᱵᱚᱸᱫᱚ ᱠᱟᱛᱮ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱯᱞᱮᱭᱟᱨ ᱵᱚᱸᱫᱚ ᱢᱮ",
    captions: "ᱥᱟᱵᱴᱟᱭᱴᱮᱞ",
    cannotPlay: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱱᱚᱣᱟ ᱵᱨᱟᱣᱡᱚᱨ ᱨᱮ ᱵᱟᱝ ᱪᱟᱹᱞᱩᱜᱼᱟ᱾",
    downloadInstead: "ᱚᱱᱟ ᱵᱚᱫᱚᱞ ᱨᱮ ᱨᱮᱫ ᱟᱹᱛᱩᱨᱟᱬᱜᱚ ᱢᱮ",
    speed: "ᱥᱯᱤᱰ",
    rate: "{rate}×",
    openFile: "ᱵᱷᱤᱰᱤᱭᱳ ᱨᱮᱫ ᱡᱷᱤᱡᱽ ᱢᱮ",
    docked: "ᱱᱚᱣᱟ ᱵᱷᱤᱰᱤᱭᱳ ᱫᱚ ᱥᱠᱨᱤᱱ ᱨᱮᱭᱟᱜ ᱠᱚᱱᱟ ᱨᱮ ᱪᱟᱹᱞᱩ ᱠᱟᱱᱟ᱾ ᱫᱚᱦᱲᱟ ᱱᱚᱸᱰᱮ ᱟᱹᱜᱩ ᱞᱟᱹᱜᱤᱫ ᱥᱠᱨᱚᱞ ᱠᱟᱛᱮ ᱚᱱᱟ ᱴᱷᱮᱱ ᱨᱩᱣᱟᱹᱲ " +
    "ᱢᱮ᱾"
  },
  richText: {
    callouts: { note: "ᱧᱮᱛᱮᱞ", tip: "ᱩᱯᱟᱹᱭ", warning: "ᱥᱚᱱᱛᱚᱨ", danger: "ᱞᱟᱹᱠᱛᱤ" },
    linkToSection: "ᱱᱚᱣᱟ ᱦᱟᱹᱴᱤᱧ ᱨᱮᱭᱟᱜ ᱡᱚᱱᱚᱲ",
    imageMissing: "ᱱᱚᱣᱟ ᱪᱤᱛᱟᱹᱨ ᱫᱚ ᱵᱟᱹᱱᱩᱜᱼᱟ᱾ ᱚᱱᱟ ᱨᱮᱭᱟᱜ ᱨᱮᱫ ᱫᱚ ᱩᱪᱟᱹᱲ ᱥᱮ ᱚᱪᱚᱜ ᱦᱩᱭ ᱫᱟᱲᱮᱭᱟᱜᱼᱟ᱾",
    table: "ᱴᱮᱵᱚᱞ",
    seeFootnote: " — ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱧᱮᱞ ᱢᱮ",
    footnotes: "ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞᱠᱚ",
    backToFootnote: "ᱚᱞ ᱨᱮ ᱞᱟᱛᱟᱨ ᱧᱮᱛᱮᱞ {index} ᱛᱮ ᱨᱩᱣᱟᱹᱲ ᱢᱮ"
  },
  carousel: {
    turnLeft: "ᱠᱮᱨᱳᱥᱮᱞ ᱞᱮᱸᱜᱟ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    turnRight: "ᱠᱮᱨᱳᱥᱮᱞ ᱡᱚᱡᱚᱢ ᱥᱮᱫ ᱜᱷᱩᱨᱟᱹᱣ ᱢᱮ",
    noPicture: "ᱱᱚᱣᱟ ᱠᱟᱨᱰ ᱞᱟᱹᱜᱤᱫ ᱡᱟᱦᱟᱸ ᱪᱤᱛᱟᱹᱨ ᱵᱟᱝ ᱵᱟᱪᱷᱟᱣ ᱟᱠᱟᱱᱟ᱾"
  },
  select: {
    options: "ᱵᱟᱪᱷᱟᱣᱠᱚ",
    optionsNamed: "{label}: ᱵᱟᱪᱷᱟᱣᱠᱚ",
    filter: "ᱵᱟᱪᱷᱟᱣ ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱢᱮ",
    filterNamed: "{label}: ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱢᱮ",
    filterPlaceholder: "ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱞᱟᱹᱜᱤᱫ ᱚᱞ ᱢᱮ",
    noMatches: "ᱡᱟᱦᱟᱸ ᱚᱨᱡᱚ ᱵᱟᱝ ᱧᱟᱢ ᱞᱮᱱᱟ",
    count: "{count} ᱵᱟᱪᱷᱟᱣ",
    matching: "{total} ᱵᱟᱪᱷᱟᱣ ᱠᱷᱚᱱ {count} ᱫᱚ {query} ᱥᱟᱶ ᱢᱤᱞᱟᱹᱣ ᱠᱟᱱᱟ",
    capped: "{total} ᱠᱷᱚᱱ ᱯᱟᱹᱦᱤᱞ {shown} ᱩᱫᱩᱜᱚᱜ ᱠᱟᱱᱟ᱾ ᱥᱩᱪᱤ ᱠᱷᱟᱴᱚ ᱞᱟᱹᱜᱤᱫ ᱟᱨᱦᱚᱸ ᱚᱞ ᱢᱮ᱾",
    clearSearch: "ᱥᱮᱸᱫᱽᱨᱟ ᱜᱮᱫ ᱜᱤᱰᱤ ᱢᱮ"
  },
  tagList: {
    more: "+{count} ᱟᱨᱦᱚᱸ"
  },
  listing: {
    pages: "ᱥᱟᱦᱴᱟᱠᱚ",
    previous: "ᱞᱟᱦᱟᱛᱮᱱᱟᱜ",
    next: "ᱛᱟᱭᱚᱢᱛᱮᱱᱟᱜ",
    page: "ᱥᱟᱦᱴᱟ {page}"
  },
  share: {
    heading: "ᱦᱟᱹᱴᱤᱧ ᱢᱮ",
    on: "{name} ᱨᱮ ᱦᱟᱹᱴᱤᱧ ᱢᱮ (ᱱᱟᱣᱟ ᱴᱮᱵ ᱨᱮ ᱡᱷᱤᱡᱚᱜᱼᱟ)",
    email: "ᱤᱢᱮᱞ ᱛᱮ ᱦᱟᱹᱴᱤᱧ ᱢᱮ",
    copy: "ᱡᱚᱱᱚᱲ ᱠᱚᱯᱤ ᱢᱮ",
    copied: "ᱡᱚᱱᱚᱲ ᱠᱚᱯᱤ ᱮᱱᱟ",
    copyFailed: "ᱡᱚᱱᱚᱲ ᱵᱟᱝ ᱠᱚᱯᱤ ᱜᱟᱱ ᱞᱮᱱᱟ",
    copyFailedText: "ᱴᱷᱤᱠᱟᱹᱱᱟ ᱯᱟᱱᱛᱮ ᱠᱷᱚᱱ ᱠᱚᱯᱤ ᱢᱮ: {url}",
    native: "ᱢᱤᱫ ᱮᱯ ᱛᱮ ᱦᱟᱹᱴᱤᱧ ᱢᱮ"
  },
  lightbox: {
    viewer: "ᱯᱩᱨᱟᱹ ᱥᱠᱨᱤᱱ ᱨᱮ ᱪᱤᱛᱟᱹᱨᱠᱚ",
    viewerOf: "{label}: ᱯᱩᱨᱟᱹ ᱥᱠᱨᱤᱱ ᱨᱮ ᱪᱤᱛᱟᱹᱨᱠᱚ",
    position: "{count} ᱠᱷᱚᱱ {n}",
    announce: "ᱪᱤᱛᱟᱹᱨ {n}, ᱥᱟᱱᱟᱢ {count} ᱠᱷᱚᱱ",
    close: "ᱵᱚᱸᱫᱚ ᱢᱮ",
    previous: "ᱞᱟᱦᱟᱛᱮᱱᱟᱜ ᱪᱤᱛᱟᱹᱨ",
    next: "ᱛᱟᱭᱚᱢᱛᱮᱱᱟᱜ ᱪᱤᱛᱟᱹᱨ"
  },
  retryAfter: {
    seconds: { one: "{count} ᱥᱮᱠᱮᱱᱰ", two: "{count} ᱥᱮᱠᱮᱱᱰ", other: "{count} ᱥᱮᱠᱮᱱᱰ" },
    minutes: { one: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱤᱯᱤᱡ", two: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱤᱯᱤᱡ", other: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱤᱯᱤᱡ" },
    hours: { one: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱟᱲᱟᱝ", two: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱟᱲᱟᱝ", other: "ᱟᱱᱫᱟᱡᱽ {count} ᱴᱟᱲᱟᱝ" }
  }
};
