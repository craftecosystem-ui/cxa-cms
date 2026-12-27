import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/shared/en";

export const mni: Translation<typeof en> = {
  pageHero: {
    coverAlt: "ꯀꯚꯔꯒꯤ ꯃꯃꯤ: {title}"
  },
  breadcrumbs: {
    label: "ꯂꯃꯥꯏꯒꯤ ꯂꯝꯕꯤ"
  },
  toolbar: {
    time: "ꯃꯇꯝ",
    anyTime: "ꯃꯇꯝ ꯑꯃꯍꯦꯛꯇ",
    from: "ꯍꯧꯔꯛꯐꯝ",
    to: "ꯂꯣꯏꯁꯤꯟꯐꯝ",
    apply: "ꯁꯤꯖꯤꯟꯅꯕꯤꯌꯨ",
    filters: "ꯐꯤꯜꯇꯔꯁꯤꯡ"
  },
  resultSummary: {
    none: "ꯎꯠꯅꯕ {singular} ꯑꯃꯠꯇ ꯂꯩꯇꯦ",
    all: { one: "ꯎꯠꯂꯤ — {noun}: {total}", other: "ꯄꯨꯝꯅꯃꯛ ꯎꯠꯂꯤ — {noun}: ꯄꯨꯝꯅꯃꯛꯇ {total}" },
    range: "{noun}: {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {first}–{last} ꯎꯠꯂꯤ",
    atLeast: "ꯈ꯭ꯋꯥꯏꯗꯒꯤ ꯍꯟꯊꯕꯗ {count}",
    capOmitted: {
      one: "ꯄꯔꯦꯡ ꯑꯁꯤꯗ {plural} {cap} ꯐꯥꯎꯕ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ {left}: ꯃꯥꯟꯅꯕ ꯑꯍꯦꯟꯕ {omitted} ꯎꯠꯇꯦ꯫",
      other: "ꯄꯔꯦꯡ ꯑꯁꯤꯗ {plural} {cap} ꯐꯥꯎꯕ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ {left}: ꯃꯥꯟꯅꯕ ꯑꯍꯦꯟꯕ {omitted} ꯎꯠꯇꯦ꯫"
    },
    omitted: {
      one: "{left}: ꯃꯥꯟꯅꯕ ꯑꯍꯦꯟꯕ {omitted} ꯎꯠꯇꯦ꯫",
      other: "{left}: ꯃꯥꯟꯅꯕ ꯑꯍꯦꯟꯕ {omitted} ꯎꯠꯇꯦ꯫"
    },
    capOnly: "ꯄꯔꯦꯡ ꯑꯁꯤꯗ {plural} {cap} ꯐꯥꯎꯕ ꯈꯛꯇꯃꯛ ꯂꯩ꯫ ꯎꯠꯇꯕ ꯃꯥꯟꯅꯕ ꯑꯍꯦꯟꯕ ꯂꯩꯔꯤ꯫",
    cut: "ꯄꯔꯦꯡ ꯑꯁꯤ ꯃꯌꯥꯏꯗ ꯂꯦꯞꯈꯤ꯫ ꯃꯐꯝ ꯑꯁꯤꯗ ꯎꯠꯂꯤꯕꯗꯒꯤ ꯍꯦꯟꯅ {plural} ꯂꯩ꯫"
  },
  personCard: {
    since: "{from}ꯗꯒꯤ",
    until: "{to} ꯐꯥꯎꯕ",
    interests: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯍꯤꯔꯝꯁꯤꯡ"
  },
  hero: {
    pictured: "ꯃꯃꯤꯗ",
    plateAlt: "ꯐꯣꯇꯣꯁꯤꯡꯒꯤ ꯄ꯭ꯂꯦꯠ: {title}"
  },
  sheets: {
    "Textile-based crafts": "ꯐꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Metal crafts": "ꯃꯦꯇꯦꯜꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Stone crafts": "ꯅꯨꯡꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Wood crafts": "ꯎꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Leather crafts": "ꯂꯦꯗꯔꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Natural fibre and grass crafts": "ꯃꯍꯧꯁꯥꯒꯤ ꯐꯥꯏꯕꯔ ꯑꯃꯁꯨꯡ ꯅꯥꯄꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Mud-based crafts": "ꯂꯩꯃꯥꯏꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Paper crafts": "ꯆꯦꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Miscellaneous crafts": "ꯃꯈꯜ ꯀꯌꯥꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    Embroidery: "ꯑꯦꯝꯕ꯭ꯔꯣꯏꯗꯔꯤ",
    "Hand block printing": "ꯈꯨꯠꯅ ꯕ꯭ꯂꯣꯛ ꯄ꯭ꯔꯤꯟꯇꯤꯡ ꯇꯧꯕ",
    "Carpets, rugs and durries": "ꯀꯥꯔꯄꯦꯠ, ꯔꯒ ꯑꯃꯁꯨꯡ ꯗꯔꯤ",
    "Other textile-based crafts": "ꯑꯇꯣꯞꯄ ꯐꯤꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    Silver: "ꯂꯨꯄꯥ",
    Gold: "ꯁꯅꯥ",
    Bronze: "ꯕ꯭ꯔꯣꯟꯖ",
    Brass: "ꯕ꯭ꯔꯥꯁ",
    Iron: "ꯌꯣꯠ",
    Copper: "ꯀꯣꯔꯤ",
    "Other metal crafts": "ꯑꯇꯣꯞꯄ ꯃꯦꯇꯦꯜꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Stone carving": "ꯅꯨꯡꯗ ꯀꯥꯔꯚꯤꯡ",
    "Stone inlay": "ꯅꯨꯡꯒꯤ ꯏꯟꯂꯦ",
    "Other stone crafts": "ꯑꯇꯣꯞꯄ ꯅꯨꯡꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Wooden artwares": "ꯎꯒꯤ ꯑꯥꯔꯠ ꯄꯣꯠꯁꯤꯡ",
    "Wood carving": "ꯎꯗ ꯀꯥꯔꯚꯤꯡ",
    "Wood inlay and marquetry": "ꯎꯒꯤ ꯏꯟꯂꯦ ꯑꯃꯁꯨꯡ ꯃꯥꯔꯀꯦꯇ꯭ꯔꯤ",
    "Wood turning and lacquer ware": "ꯎ ꯇꯔꯅꯤꯡ ꯑꯃꯁꯨꯡ ꯂꯦꯀꯔꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Wooden furniture": "ꯎꯒꯤ ꯐꯔꯅꯤꯆꯔ",
    "Leather footwear": "ꯂꯦꯗꯔꯒꯤ ꯈꯣꯡꯎꯞ",
    "Other leather articles": "ꯑꯇꯣꯞꯄ ꯂꯦꯗꯔꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Natural fibre": "ꯃꯍꯧꯁꯥꯒꯤ ꯐꯥꯏꯕꯔ",
    "Cane and bamboo": "ꯀꯦꯟ ꯑꯃꯁꯨꯡ ꯋꯥ",
    "Grass work": "ꯅꯥꯄꯤꯒꯤ ꯊꯕꯛ",
    "Leaf, reed and rattan": "ꯃꯅꯥ, ꯔꯤꯗ ꯑꯃꯁꯨꯡ ꯔꯦꯇꯟ",
    "Terracotta and pottery": "ꯇꯦꯔꯥꯀꯣꯇꯥ ꯑꯃꯁꯨꯡ ꯆꯐꯨ ꯁꯦꯝꯕ",
    "Other mud-based crafts": "ꯑꯇꯣꯞꯄ ꯂꯩꯃꯥꯏꯒꯤ ꯈꯨꯠꯁꯥ ꯍꯩꯕ",
    "Folk painting": "ꯃꯤꯌꯥꯝꯒꯤ ꯃꯃꯤ ꯌꯦꯛꯄ",
    Jewellery: "ꯖꯨꯌꯦꯂꯔꯤ",
    "Bone, horn and shell": "ꯁꯔꯨ, ꯍꯣꯔꯟ ꯑꯃꯁꯨꯡ ꯁꯦꯜ",
    "Lac and wax": "ꯂꯦꯛ ꯑꯃꯁꯨꯡ ꯋꯦꯛꯁ",
    "Figurines and toys": "ꯑꯄꯤꯛꯄ ꯃꯨꯔꯇꯤꯁꯤꯡ ꯑꯃꯁꯨꯡ ꯁꯥꯟꯅꯕꯒꯤ ꯄꯣꯠꯁꯤꯡ",
    "Musical instruments": "ꯏꯁꯩꯒꯤ ꯈꯨꯠꯂꯥꯏꯁꯤꯡ",
    "Glass and beads": "ꯒ꯭ꯂꯥꯁ ꯑꯃꯁꯨꯡ ꯕꯤꯗꯁꯤꯡ"
  },
  craftImages: {
    bandhani: {
      title: "ꯕꯥꯟꯙꯅꯤ ꯇꯥꯏ-ꯗꯥꯏ",
      region: "ꯒꯨꯖꯔꯥꯠ ꯑꯃꯁꯨꯡ ꯔꯥꯖꯁꯊꯥꯟ"
    },
    bidriware: {
      title: "ꯕꯤꯗ꯭ꯔꯤ ꯄꯣꯠꯁꯤꯡꯒꯤ ꯏꯟꯂꯦ",
      region: "ꯕꯤꯗꯔ, ꯀꯔꯅꯥꯇꯀ"
    },
    "block-print": {
      title: "ꯈꯨꯠꯅ ꯕ꯭ꯂꯣꯛ ꯄ꯭ꯔꯤꯟꯇꯤꯡ ꯇꯧꯕ",
      region: "ꯕꯒꯔꯨ ꯑꯃꯁꯨꯡ ꯁꯥꯡꯒꯥꯅꯦꯔ, ꯔꯥꯖꯁꯊꯥꯟ"
    },
    "blue-pottery": {
      title: "ꯕ꯭ꯂꯨ ꯄꯣꯇꯔꯤ",
      region: "ꯖꯩꯄꯨꯔ, ꯔꯥꯖꯁꯊꯥꯟ"
    },
    "brass-casting": {
      title: "ꯕ꯭ꯔꯥꯁ ꯑꯃꯁꯨꯡ ꯕꯦꯜ-ꯃꯦꯇꯦꯜꯒꯤ ꯊꯕꯛ",
      region: "ꯃꯣꯔꯥꯗꯥꯕꯥꯗ, ꯎꯠꯇꯔ ꯄ꯭ꯔꯗꯦꯁ"
    },
    channapatna: {
      title: "ꯆꯟꯅꯄꯠꯅꯒꯤ ꯂꯦꯀꯔ ꯇꯧꯔꯕ ꯁꯥꯟꯅꯕꯒꯤ ꯄꯣꯠꯁꯤꯡ",
      region: "ꯆꯟꯅꯄꯠꯅ, ꯀꯔꯅꯥꯇꯀ"
    },
    chikankari: {
      title: "ꯆꯤꯀꯟꯀꯥꯔꯤ ꯑꯦꯝꯕ꯭ꯔꯣꯏꯗꯔꯤ",
      region: "ꯂꯛꯅꯧ, ꯎꯠꯇꯔ ꯄ꯭ꯔꯗꯦꯁ"
    },
    dhokra: {
      title: "ꯙꯣꯀ꯭ꯔꯥ ꯂꯣꯁ꯭ꯠ-ꯋꯦꯛꯁ ꯀꯥꯁ꯭ꯇꯤꯡ",
      region: "ꯕꯁ꯭ꯇꯔ, ꯁꯠꯇꯤꯁꯒꯔ"
    },
    handloom: {
      title: "ꯍꯦꯟꯗꯂꯨꯝꯗ ꯐꯤ ꯁꯥꯕ",
      region: "ꯀꯥꯟꯆꯤꯄꯨꯔꯝ, ꯇꯥꯃꯤꯜ ꯅꯥꯗꯨ"
    },
    "harappan-carnelian": {
      title: "ꯍꯔꯥꯞꯄꯟ ꯀꯥꯔꯅꯦꯂꯤꯌꯟ ꯕꯤꯗꯁꯤꯡ",
      region: "ꯏꯟꯗꯁ ꯇꯝꯄꯥꯛ ꯈꯨꯟꯊꯣꯛꯂꯝꯒꯤ ꯊꯕꯛ ꯇꯧꯐꯝꯁꯤꯡꯗ ꯁꯦꯝꯕ, ꯎꯔꯗ ꯐꯪꯈꯤꯕ"
    },
    jaali: {
      title: "ꯅꯨꯡꯒꯤ ꯖꯥꯂꯤ",
      region: "ꯔꯥꯖꯁꯊꯥꯟ ꯑꯃꯁꯨꯡ ꯒꯨꯖꯔꯥꯠ"
    },
    kalamkari: {
      title: "ꯀꯂꯝꯀꯥꯔꯤ ꯈꯨꯠꯅ ꯃꯃꯤ ꯌꯦꯛꯄ",
      region: "ꯁ꯭ꯔꯤꯀꯥꯂꯍꯁ꯭ꯇꯤ, ꯑꯟꯙ꯭ꯔ ꯄ꯭ꯔꯗꯦꯁ"
    },
    kantha: {
      title: "ꯀꯥꯟꯊꯥ ꯔꯅꯤꯡ ꯁ꯭ꯇꯤꯆ",
      region: "ꯕꯦꯡꯒꯜ"
    },
    "khurja-pottery": {
      title: "ꯈꯨꯔꯖꯥꯒꯤ ꯒ꯭ꯂꯦꯖ ꯇꯧꯔꯕ ꯆꯐꯨꯁꯤꯡ",
      region: "ꯈꯨꯔꯖꯥ, ꯎꯠꯇꯔ ꯄ꯭ꯔꯗꯦꯁ"
    },
    kolam: {
      title: "ꯀꯣꯂꯝ: ꯐ꯭ꯂꯣꯔꯗ ꯌꯦꯛꯄ ꯃꯌꯦꯛ",
      region: "ꯇꯥꯃꯤꯜ ꯅꯥꯗꯨ"
    },
    "krishnanagar-clay": {
      title: "ꯀ꯭ꯔꯤꯁ꯭ꯅꯅꯒꯔꯒꯤ ꯂꯩꯃꯥꯏꯒꯤ ꯃꯨꯔꯇꯤꯁꯤꯡ",
      region: "ꯘꯨꯔꯅꯤ, ꯀ꯭ꯔꯤꯁ꯭ꯅꯅꯒꯔ, ꯋꯦꯁꯠ ꯕꯦꯡꯒꯜ"
    },
    madhubani: {
      title: "ꯃꯙꯨꯕꯅꯤ ꯃꯃꯤ ꯌꯦꯛꯄ",
      region: "ꯃꯤꯊꯤꯂꯥ, ꯕꯤꯍꯥꯔ"
    },
    "mahabalipuram-sculpture": {
      title: "ꯒ꯭ꯔꯦꯅꯥꯏꯠꯀꯤ ꯃꯨꯔꯇꯤ ꯁꯦꯝꯕ ꯊꯕꯛ ꯇꯧꯐꯝ",
      region: "ꯃꯍꯥꯕꯂꯤꯄꯨꯔꯝ, ꯇꯥꯃꯤꯜ ꯅꯥꯗꯨ"
    },
    "nartiang-monoliths": {
      title: "ꯅꯥꯔꯇꯤꯌꯥꯡꯒꯤ ꯂꯦꯞꯂꯤꯕ ꯅꯨꯡꯁꯤꯡ",
      region: "ꯅꯣꯡꯆꯨꯞ ꯖꯌꯟꯇꯤꯌꯥ ꯆꯤꯡ, ꯃꯦꯘꯥꯂꯌ"
    },
    "papier-mache": {
      title: "ꯄꯦꯄꯤꯌꯥꯔ-ꯃꯥꯁꯦꯒꯤ ꯄꯦꯟ ꯊꯝꯕ ꯕꯣꯛꯁ",
      region: "ꯀꯥꯁꯃꯤꯔ"
    },
    pashmina: {
      title: "ꯄꯁ꯭ꯃꯤꯅꯥ ꯐꯤ ꯈꯨꯠꯅ ꯁꯥꯕ",
      region: "ꯁ꯭ꯔꯤꯅꯒꯔ, ꯀꯥꯁꯃꯤꯔ"
    },
    patola: {
      title: "ꯄꯇꯣꯂꯥ ꯗꯕꯜ ꯏꯀꯠ",
      region: "ꯄꯥꯇꯟ, ꯒꯨꯖꯔꯥꯠ"
    },
    pattachitra: {
      title: "ꯄꯠꯇꯆꯤꯇ꯭ꯔ ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯃꯃꯤ ꯌꯦꯛꯄ",
      region: "ꯔꯘꯨꯔꯥꯖꯄꯨꯔ, ꯑꯣꯗꯤꯁꯥ"
    },
    phulkari: {
      title: "ꯐꯨꯜꯀꯥꯔꯤ ꯗꯥꯔꯅꯤꯡ ꯁ꯭ꯇꯤꯆ",
      region: "ꯄꯟꯖꯥꯕ"
    },
    pichwai: {
      title: "ꯄꯤꯆꯋꯥꯏ: ꯂꯥꯏꯁꯪꯗ ꯊꯝꯕ ꯐꯤꯒꯤ ꯃꯃꯤ",
      region: "ꯅꯥꯊꯗ꯭ꯋꯥꯔꯥ, ꯔꯥꯖꯁꯊꯥꯟ"
    },
    terracotta: {
      title: "ꯂꯥꯏꯁꯪꯒꯤ ꯇꯦꯔꯥꯀꯣꯇꯥ ꯊꯕꯛ",
      region: "ꯕꯤꯁ꯭ꯅꯨꯄꯨꯔ, ꯋꯦꯁꯠ ꯕꯦꯡꯒꯜ"
    },
    thanjavur: {
      title: "ꯇꯟꯖꯥꯚꯨꯔꯒꯤ ꯁꯅꯥꯅ ꯁꯦꯝꯖꯤꯟꯕ ꯃꯃꯤ",
      region: "ꯇꯟꯖꯥꯚꯨꯔ, ꯇꯥꯃꯤꯜ ꯅꯥꯗꯨ"
    },
    warli: {
      title: "ꯋꯥꯔꯂꯤ ꯐꯛꯂꯥꯡꯗ ꯃꯃꯤ ꯌꯦꯛꯄ",
      region: "ꯄꯥꯂꯘꯔ, ꯃꯍꯥꯔꯥꯁꯇ꯭ꯔ"
    },
    "wood-carving": {
      title: "ꯎꯗ ꯀꯥꯔꯚꯤꯡ",
      region: "ꯑꯣꯗꯤꯁꯥ"
    },
    zardozi: {
      title: "ꯖꯔꯗꯣꯖꯤ ꯃꯦꯇꯦꯜ ꯑꯦꯝꯕ꯭ꯔꯣꯏꯗꯔꯤ",
      region: "ꯍꯩꯗꯔꯕꯥꯗ, ꯇꯦꯂꯪꯒꯥꯅꯥ"
    }
  },
  blocks: {
    researchHeading: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝꯁꯤꯡ",
    researchEmptyTitle: "ꯎꯠꯅꯕ ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    researchEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    exploreArea: "ꯂꯝ ꯑꯁꯤ ꯌꯦꯡꯁꯤꯟꯕꯤꯌꯨ",
    peopleEmptyTitle: "{plural}: ꯎꯠꯅꯕ ꯀꯅꯥꯁꯨ ꯂꯩꯇ꯭ꯔꯤ",
    peopleEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯃꯤꯑꯣꯏ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    projectsEmptyStage: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯗ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    projectsEmpty: "ꯎꯠꯅꯕ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    projectsEmptyStageText: "ꯍꯧꯖꯤꯛ ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯗ ꯎꯠꯅꯕ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    projectsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯄ꯭ꯔꯣꯖꯦꯛꯇ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    newsEmpty: "ꯎꯠꯅꯕ ꯄꯥꯎ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    newsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯄꯥꯎ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    eventsEmptyPast: "ꯎꯠꯅꯕ ꯃꯃꯥꯡꯒꯤ ꯊꯧꯔꯝ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    eventsEmptyUpcoming: "ꯍꯧꯖꯤꯛꯇꯗꯤ ꯂꯥꯛꯀꯗꯕ ꯊꯧꯔꯝ ꯑꯃꯠꯇ ꯂꯩꯇꯦ",
    eventsEmptyPastText: "ꯊꯧꯔꯝꯁꯤꯡ ꯂꯣꯏꯔꯕ ꯃꯇꯨꯡꯗ ꯃꯐꯝ ꯑꯁꯤꯗ ꯂꯥꯛꯀꯅꯤ꯫",
    eventsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯊꯧꯔꯝ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    partnersEmpty: "ꯎꯠꯅꯕ ꯄꯨꯟꯅ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕ ꯀꯥꯡꯂꯨꯞ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    partnersEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯄꯨꯟꯅ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕ ꯀꯥꯡꯂꯨꯞ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    readMore: "ꯍꯦꯟꯅ ꯄꯥꯕꯤꯌꯨ",
    statsSuspended: "ꯃꯁꯤꯡ ꯑꯁꯤꯁꯤꯡ ꯍꯧꯖꯤꯛ ꯎꯠꯇꯦ꯫",
    pictureMissing: "ꯁꯔꯨꯛ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯈꯟꯈꯤꯕ ꯃꯃꯤ ꯑꯗꯨ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    chapterPictureMissing: "ꯆꯦꯞꯇꯔ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇ ꯈꯟꯗ꯭ꯔꯤ꯫",
    researchNote: "ꯊꯤꯖꯤꯟꯕꯒꯤ ꯂꯝ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    peopleNote: "{plural}: {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    partnersNote: "ꯄꯨꯟꯅ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕ ꯀꯥꯡꯂꯨꯞ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    projectsNote: "ꯄ꯭ꯔꯣꯖꯦꯛꯇ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    newsNote: "ꯄꯥꯎ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    eventsNote: "ꯊꯧꯔꯝ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    eventsSplit: "{date}ꯗ ꯈꯥꯏꯗꯣꯛꯂꯤ: ꯑꯍꯥꯟꯕꯗ ꯂꯥꯛꯀꯗꯕꯁꯤꯡ, ꯃꯗꯨꯒꯤ ꯃꯇꯨꯡꯗ ꯃꯃꯥꯡꯗ ꯄꯥꯡꯊꯣꯛꯂꯕꯁꯤꯡ꯫",
    eventsBefore: "{date}ꯒꯤ ꯃꯃꯥꯡꯗ ꯂꯣꯏꯔꯕ ꯊꯧꯔꯝꯁꯤꯡ, ꯈ꯭ꯋꯥꯏꯗꯒꯤ ꯑꯅꯧꯕꯗꯒꯤ ꯍꯧꯔꯒ꯫",
    eventsFrom: "{date}ꯗ ꯅꯠꯇ꯭ꯔꯒ ꯃꯗꯨꯒꯤ ꯃꯇꯨꯡꯗ ꯂꯥꯛꯀꯗꯕ ꯊꯧꯔꯝꯁꯤꯡ, ꯈ꯭ꯋꯥꯏꯗꯒꯤ ꯊꯨꯅ ꯂꯥꯛꯀꯗꯕꯗꯒꯤ ꯍꯧꯔꯒ꯫",
    register: "ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯇꯧꯕꯤꯌꯨ",
    registerFor: "ꯔꯦꯖꯤꯁ꯭ꯇ꯭ꯔꯦꯁꯟ ꯇꯧꯕꯤꯌꯨ: {title}",
    albumsNote: "ꯑꯦꯜꯕꯝ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    picturesNote: "ꯃꯃꯤ {matched}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {shown} ꯎꯠꯂꯤ꯫",
    picturesRail: "{name} — ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯇꯧꯕ ꯌꯥꯕ ꯃꯃꯤꯁꯤꯡ",
    pictureCount: { one: "ꯃꯃꯤ {count}", other: "ꯃꯃꯤ {count}" },
    opensInNewTab: " (ꯑꯅꯧꯕ ꯇꯦꯕ ꯑꯃꯗ ꯍꯥꯡꯗꯣꯛꯀꯅꯤ)",
    linkUnavailable: "ꯂꯤꯉ꯭ꯛ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    peopleKinds: {
      all: "ꯃꯤꯑꯣꯏꯁꯤꯡ",
      FACULTY: "ꯑꯣꯖꯥꯁꯤꯡ",
      SCIENTIST: "ꯁꯥꯏꯟꯇꯤꯁ꯭ꯠꯁꯤꯡ",
      RESEARCHER: "ꯊꯤꯖꯤꯟꯕ ꯃꯤꯑꯣꯏꯁꯤꯡ",
      STUDENT: "ꯃꯍꯩꯔꯣꯏꯁꯤꯡ",
      STAFF: "ꯁ꯭ꯇꯥꯐꯁꯤꯡ",
      VISITOR: "ꯚꯤꯖꯤꯇꯔꯁꯤꯡ",
      ALUMNUS: "ꯃꯃꯥꯡꯒꯤ ꯃꯤꯑꯣꯏꯁꯤꯡ",
      DC_HANDICRAFTS: "ꯗꯤꯚꯦꯂꯞꯃꯦꯟꯠ ꯀꯃꯤꯁꯅꯔ (ꯍꯦꯟꯗꯤꯀ꯭ꯔꯥꯐ꯭ꯠꯁ)ꯒꯤ ꯄ꯭ꯔꯣꯐꯥꯏꯜꯁꯤꯡ"
    },
    bannerPictureMissing: "ꯕꯦꯅꯔ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇ ꯈꯟꯗ꯭ꯔꯤ꯫",
    stagePictureMissing: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇ ꯈꯟꯗ꯭ꯔꯤ꯫",
    cardPictureMissing: "ꯀꯥꯔꯗ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯈꯟꯈꯤꯕ ꯐꯣꯇꯣ ꯑꯗꯨ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    railEmpty: "ꯂꯥꯏꯟ ꯑꯁꯤꯗ ꯀꯥꯔꯗ ꯑꯃꯠꯇ ꯍꯥꯄꯆꯤꯟꯗ꯭ꯔꯤ꯫",
    railLabel: "{name} — ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯇꯧꯕ ꯌꯥꯕ ꯀꯥꯔꯗꯀꯤ ꯂꯥꯏꯟ",
    railCardNoTitle: "ꯀꯥꯔꯗ ꯑꯁꯤꯗ ꯂꯤꯉ꯭ꯛ ꯂꯩ ꯑꯗꯨꯕꯨ ꯃꯃꯤꯡ ꯂꯩꯇꯦ, ꯃꯔꯝ ꯑꯗꯨꯅ ꯃꯁꯤ ꯂꯤꯉ꯭ꯛ ꯑꯣꯏꯅ ꯎꯠꯇꯦ꯫",
    mapUnplaced: {
      one: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ {count} ꯃꯦꯞꯇ ꯎꯠꯇꯕ ꯃꯐꯝ ꯑꯃꯗꯒꯤ ꯂꯥꯛꯂꯤ꯫",
      other: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ {count} ꯃꯦꯞꯇ ꯎꯠꯇꯕ ꯃꯐꯝꯁꯤꯡꯗꯒꯤ ꯂꯥꯛꯂꯤ꯫"
    },
    galleryEmptyAlbums: "ꯎꯠꯅꯕ ꯑꯦꯜꯕꯝ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    galleryEmptyPictures: "ꯎꯠꯅꯕ ꯃꯃꯤ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    galleryEmptyAlbumsText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯑꯦꯜꯕꯝ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    galleryEmptyPicturesText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯃꯃꯤ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    downloadsEmptyCategory: "{category}: ꯐꯥꯏꯜ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    downloadsEmpty: "ꯗꯥꯎꯟꯂꯣꯗ ꯇꯧꯅꯕ ꯐꯥꯏꯜ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    downloadsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯐꯥꯏꯜ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    publicationsEmptyKind: "{kind}: ꯎꯠꯅꯕ ꯀꯔꯤꯁꯨ ꯂꯩꯇ꯭ꯔꯤ",
    publicationsEmpty: "ꯎꯠꯅꯕ ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟ ꯑꯃꯠꯇ ꯂꯩꯇ꯭ꯔꯤ",
    publicationsEmptyText: "ꯍꯧꯖꯤꯛ ꯎꯠꯅꯕ ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟ ꯑꯃꯠꯇ ꯂꯩꯇꯦ꯫",
    publicationKindPlurals: {
      JOURNAL_ARTICLE: "ꯖꯔꯅꯦꯜꯒꯤ ꯑꯥꯔꯇꯤꯀꯜꯁꯤꯡ",
      CONFERENCE_PAPER: "ꯀꯟꯐꯔꯦꯟꯁꯀꯤ ꯄꯦꯄꯔꯁꯤꯡ",
      BOOK: "ꯂꯥꯏꯔꯤꯛꯁꯤꯡ",
      BOOK_CHAPTER: "ꯂꯥꯏꯔꯤꯛꯀꯤ ꯆꯦꯞꯇꯔꯁꯤꯡ",
      PATENT: "ꯄꯦꯇꯦꯟꯠꯁꯤꯡ",
      DATASET: "ꯗꯦꯇꯥꯁꯦꯠꯁꯤꯡ",
      SOFTWARE: "ꯁꯣꯐꯠꯋꯦꯌꯥꯔ",
      PREPRINT: "ꯄ꯭ꯔꯤꯄ꯭ꯔꯤꯟꯠꯁꯤꯡ",
      THESIS: "ꯊꯤꯁꯤꯁꯁꯤꯡ",
      REPORT: "ꯔꯤꯄꯣꯔꯠꯁꯤꯡ",
      FLYER: "ꯐ꯭ꯂꯥꯏꯌꯔꯁꯤꯡ",
      BOOKLET: "ꯕꯨꯛꯂꯦꯠꯁꯤꯡ"
    },
    videoMissing: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    steps: {
      open: "ꯍꯧꯖꯤꯛ ꯍꯥꯡꯗꯣꯛꯂꯤ",
      closed: "ꯊꯤꯡꯂꯦ",
      coming: "ꯍꯧꯖꯤꯛ ꯐꯥꯎꯕ ꯍꯥꯡꯗꯣꯛꯇ꯭ꯔꯤ",
      closingDate: "ꯊꯤꯡꯒꯗꯕ ꯇꯥꯡ:",
      closesIn: "ꯅꯨꯃꯤꯠ {count}ꯒꯤ ꯃꯅꯨꯡꯗ ꯊꯤꯡꯒꯅꯤ",
      closesTomorrow: "ꯍꯌꯦꯡ ꯊꯤꯡꯒꯅꯤ",
      closesToday: "ꯉꯁꯤ ꯊꯤꯡꯒꯅꯤ",
      passedYesterday: "ꯂꯣꯏꯁꯤꯟꯕꯒꯤ ꯃꯇꯝ ꯑꯁꯤ ꯉꯔꯥꯡ ꯂꯣꯏꯔꯦ",
      passedAgo: "ꯂꯣꯏꯁꯤꯟꯕꯒꯤ ꯃꯇꯝ ꯑꯁꯤ ꯅꯨꯃꯤꯠ {count}ꯒꯤ ꯃꯃꯥꯡꯗ ꯂꯣꯏꯔꯦ",
      openStep: "ꯈꯣꯡꯊꯥꯡ ꯑꯁꯤ ꯍꯥꯡꯗꯣꯛꯄꯤꯌꯨ"
    },
    pillars: {
      bases: "ꯍꯤꯡꯂꯤꯕ ꯈꯣꯝꯖꯤꯟꯕ",
      field: "ꯐꯤꯜꯗꯀꯤ ꯔꯦꯀꯣꯔꯗ",
      systems: "ꯂꯧꯁꯤꯡꯒꯤ ꯊꯥꯛ"
    },
    pillarLines: {
      bases: "ꯀꯦꯟꯗ꯭ꯔꯗ ꯂꯩꯕ ꯄꯣꯠꯂꯝ, ꯇꯦꯛꯅꯤꯛ ꯑꯃꯁꯨꯡ ꯃꯌꯦꯛ ꯈꯨꯗꯤꯡꯃꯛ, ꯁꯦꯝꯖꯤꯟ ꯁꯥꯖꯤꯟ ꯂꯩꯅ ꯑꯃꯁꯨꯡ ꯊꯤꯕ ꯌꯥꯕ ꯃꯑꯣꯡꯗ ꯊꯝꯂꯤ꯫",
      field: "ꯐꯤꯜꯗꯀꯤ ꯊꯕꯛꯅ ꯄꯨꯔꯛꯄ ꯄꯣꯠꯁꯤꯡ — ꯃꯈꯣꯏ ꯂꯥꯛꯄ ꯃꯐꯝ, ꯈꯨꯠ ꯑꯃꯁꯨꯡ ꯐꯤꯚꯝꯒ ꯂꯣꯏꯅꯅ ꯀꯦꯇꯦꯂꯣꯒ ꯇꯧꯔꯦ꯫",
      systems: "ꯄꯨꯝꯅꯃꯛꯀꯤ ꯃꯊꯛꯇ ꯋꯥꯈꯜ ꯇꯥꯕ ꯊꯥꯛ, ꯑꯅꯧꯕ ꯋꯥꯍꯪꯁꯤꯡꯒꯤ ꯄꯥꯎꯈꯨꯝ ꯄꯤꯅꯕ ꯔꯦꯀꯣꯔꯗꯁꯤꯡ ꯄꯨꯟꯁꯤꯟꯂꯤ꯫"
    },
    fallbackHeadings: {
      DOWNLOADS: "ꯗꯥꯎꯟꯂꯣꯗꯁꯤꯡ",
      EVENT_SHOWCASE: "ꯊꯧꯔꯝꯁꯤꯡ",
      GALLERY: "ꯒꯦꯂꯔꯤ",
      NEWS_SHOWCASE: "ꯄꯥꯎꯁꯤꯡ",
      PARTNER_LOGOS: "ꯄꯨꯟꯅ ꯊꯕꯛ ꯇꯧꯃꯤꯟꯅꯕ ꯀꯥꯡꯂꯨꯞꯁꯤꯡ",
      PEOPLE_SHOWCASE: "ꯃꯤꯑꯣꯏꯁꯤꯡ",
      PROJECT_SHOWCASE: "ꯄ꯭ꯔꯣꯖꯦꯛꯇꯁꯤꯡ",
      PUBLICATION_LIST: "ꯄꯥꯕ꯭ꯂꯤꯀꯦꯁꯟꯁꯤꯡ",
      FAQ: "ꯋꯥꯍꯪ ꯑꯃꯁꯨꯡ ꯄꯥꯎꯈꯨꯝ",
      LINK_GRID: "ꯂꯤꯉ꯭ꯛꯁꯤꯡ",
      PLATFORM_PILLARS: "ꯄ꯭ꯂꯦꯠꯐꯣꯔꯝꯒꯤ ꯌꯨꯝꯊꯣꯡꯁꯤꯡ",
      PROCESS_STEPS: "ꯃꯁꯤ ꯀꯔꯝꯅ ꯁꯦꯝꯕꯒꯦ",
      STATS: "ꯃꯔꯨꯑꯣꯏꯕ ꯃꯁꯤꯡꯁꯤꯡ",
      TIMELINE: "ꯇꯥꯏꯃꯂꯥꯏꯟ",
      HORIZONTAL_RAIL: "ꯀꯥꯔꯗꯀꯤ ꯂꯥꯏꯟ",
      ACTION_STEPS: "ꯃꯇꯨꯡ ꯏꯟꯒꯗꯕ ꯈꯣꯡꯊꯥꯡꯁꯤꯡ",
      FEATURE_GRID: "ꯃꯔꯨꯑꯣꯏꯕ ꯃꯒꯨꯟꯁꯤꯡ"
    },
    timelineLabel: "{heading} — ꯇꯥꯏꯃꯂꯥꯏꯟ",
    chapterOf: "ꯆꯦꯞꯇꯔ {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯆꯦꯞꯇꯔ {index}"
  },
  indiaMap: {
    crafts: { one: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ {count}", other: "ꯈꯨꯠꯁꯥ ꯍꯩꯕ {count}" },
    place: "{ordinal}, {name}, {crafts}",
    including: ", ꯃꯁꯤꯗ {name}ꯁꯨ ꯌꯥꯎꯏ",
    contactSheet: "ꯀꯟꯇꯦꯛ ꯁꯤꯠ: {title}"
  },
  video: {
    untitled: "ꯚꯤꯗꯤꯑꯣ",
    frameUntitled: "ꯍꯥꯄꯆꯤꯟꯂꯕ ꯃꯤꯗꯤꯌꯥ",
    play: "ꯆꯠꯍꯟꯕꯤꯌꯨ: ",
    watch: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯌꯦꯡꯕꯤꯌꯨ",
    loadsFrom: "ꯃꯁꯤ ꯆꯠꯍꯟꯕꯗ {host}ꯗꯒꯤ ꯄ꯭ꯂꯦꯌꯔ ꯂꯣꯗ ꯇꯧꯏ꯫",
    unavailable: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯍꯧꯖꯤꯛ ꯐꯪꯗꯦ꯫",
    stopDocked: "ꯊꯤꯡꯕꯤꯌꯨ: {title} — ꯑꯃꯁꯨꯡ ꯃꯀꯣꯟꯗ ꯂꯩꯕ ꯄ꯭ꯂꯦꯌꯔ ꯊꯤꯡꯖꯤꯟꯕꯤꯌꯨ",
    captions: "ꯀꯦꯞꯁꯟꯁꯤꯡ",
    cannotPlay: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯕ꯭ꯔꯥꯎꯖꯔ ꯑꯁꯤꯗ ꯆꯠꯍꯟꯕ ꯉꯝꯗꯦ꯫",
    downloadInstead: "ꯃꯗꯨꯒꯤ ꯃꯍꯨꯠꯇ ꯐꯥꯏꯜ ꯑꯗꯨ ꯗꯥꯎꯟꯂꯣꯗ ꯇꯧꯕꯤꯌꯨ",
    speed: "ꯁ꯭ꯄꯤꯗ",
    rate: "{rate}×",
    openFile: "ꯚꯤꯗꯤꯑꯣ ꯐꯥꯏꯜ ꯑꯗꯨ ꯍꯥꯡꯗꯣꯛꯄꯤꯌꯨ",
    docked: "ꯚꯤꯗꯤꯑꯣ ꯑꯁꯤ ꯁ꯭ꯀ꯭ꯔꯤꯟꯒꯤ ꯃꯀꯣꯟꯗ ꯆꯠꯂꯤ꯫ ꯃꯁꯤ ꯃꯐꯝ ꯑꯁꯤꯗ ꯑꯃꯨꯛ ꯍꯟꯅ ꯊꯝꯅꯕ ꯃꯗꯨꯗ ꯍꯟꯅ ꯁ꯭ꯀ꯭ꯔꯣꯜ ꯇꯧꯕꯤꯌꯨ꯫"
  },
  richText: {
    callouts: { note: "ꯅꯣꯠ", tip: "ꯄꯥꯎꯇꯥꯛ", warning: "ꯆꯦꯛꯁꯤꯟꯕ", danger: "ꯃꯔꯨꯑꯣꯏꯕ" },
    linkToSection: "ꯁꯔꯨꯛ ꯑꯁꯤꯒꯤ ꯂꯤꯉ꯭ꯛ",
    imageMissing: "ꯃꯃꯤ ꯑꯁꯤ ꯐꯪꯗꯦ꯫ ꯃꯁꯤꯒꯤ ꯐꯥꯏꯜ ꯑꯗꯨ ꯂꯦꯡꯍꯟꯂꯕ ꯅꯠꯇ꯭ꯔꯒ ꯂꯧꯊꯣꯛꯂꯕ ꯌꯥꯏ꯫",
    table: "ꯇꯦꯕꯜ",
    seeFootnote: " — ꯐꯨꯠꯅꯣꯠ {index} ꯌꯦꯡꯕꯤꯌꯨ",
    footnotes: "ꯐꯨꯠꯅꯣꯠꯁꯤꯡ",
    backToFootnote: "ꯋꯥꯍꯩꯗ ꯂꯩꯕ ꯐꯨꯠꯅꯣꯠ {index}ꯗ ꯍꯜꯂꯛꯄꯤꯌꯨ"
  },
  carousel: {
    turnLeft: "ꯀꯦꯔꯣꯁꯦꯜ ꯑꯁꯤ ꯃꯃꯥꯡꯗ ꯀꯣꯏꯍꯟꯕꯤꯌꯨ",
    turnRight: "ꯀꯦꯔꯣꯁꯦꯜ ꯑꯁꯤ ꯃꯊꯪꯗ ꯀꯣꯏꯍꯟꯕꯤꯌꯨ",
    noPicture: "ꯀꯥꯔꯗ ꯑꯁꯤꯒꯤꯗꯃꯛ ꯐꯣꯇꯣ ꯑꯃꯠꯇ ꯈꯟꯗ꯭ꯔꯤ꯫"
  },
  select: {
    options: "ꯑꯣꯄꯁꯟꯁꯤꯡ",
    optionsNamed: "{label}: ꯑꯣꯄꯁꯟꯁꯤꯡ",
    filter: "ꯑꯣꯄꯁꯟꯁꯤꯡ ꯐꯤꯜꯇꯔ ꯇꯧꯕꯤꯌꯨ",
    filterNamed: "{label}: ꯐꯤꯜꯇꯔ ꯇꯧꯕꯤꯌꯨ",
    filterPlaceholder: "ꯐꯤꯜꯇꯔ ꯇꯧꯅꯕ ꯇꯥꯏꯞ ꯇꯧꯕꯤꯌꯨ",
    noMatches: "ꯃꯥꯟꯅꯕ ꯀꯔꯤꯁꯨ ꯂꯩꯇꯦ",
    count: "ꯑꯣꯄꯁꯟ {count}",
    matching: "ꯑꯣꯄꯁꯟ {total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {count} “{query}”ꯒ ꯃꯥꯟꯅꯩ",
    capped: "{total}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯑꯍꯥꯟꯕ {shown} ꯎꯠꯂꯤ꯫ ꯄꯔꯦꯡ ꯑꯁꯤ ꯍꯟꯊꯍꯟꯅꯕ ꯃꯈꯥ ꯆꯠꯊꯗꯨꯅ ꯇꯥꯏꯞ ꯇꯧꯕꯤꯌꯨ꯫",
    clearSearch: "ꯊꯤꯕ ꯂꯧꯊꯣꯛꯄꯤꯌꯨ"
  },
  tagList: {
    more: "+{count} ꯍꯦꯟꯅ"
  },
  listing: {
    pages: "ꯂꯃꯥꯏꯁꯤꯡ",
    previous: "ꯃꯃꯥꯡꯒꯤ",
    next: "ꯃꯊꯪꯒꯤ",
    page: "ꯂꯃꯥꯏ {page}"
  },
  share: {
    heading: "ꯁꯦꯌꯔ ꯇꯧꯕꯤꯌꯨ",
    on: "{name} ꯋꯦꯕꯁꯥꯏꯠꯇ ꯁꯦꯌꯔ ꯇꯧꯕꯤꯌꯨ (ꯑꯅꯧꯕ ꯇꯦꯕ ꯑꯃꯗ ꯍꯥꯡꯗꯣꯛꯀꯅꯤ)",
    email: "ꯏꯃꯦꯜ ꯈꯨꯠꯊꯥꯡꯗ ꯁꯦꯌꯔ ꯇꯧꯕꯤꯌꯨ",
    copy: "ꯂꯤꯉ꯭ꯛ ꯀꯣꯄꯤ ꯇꯧꯕꯤꯌꯨ",
    copied: "ꯂꯤꯉ꯭ꯛ ꯀꯣꯄꯤ ꯇꯧꯔꯦ",
    copyFailed: "ꯂꯤꯉ꯭ꯛ ꯀꯣꯄꯤ ꯇꯧꯕ ꯉꯝꯗ꯭ꯔꯦ",
    copyFailedText: "ꯕ꯭ꯔꯥꯎꯖꯔꯒꯤ ꯑꯦꯗ꯭ꯔꯦꯁ ꯕꯥꯔꯗꯒꯤ ꯀꯣꯄꯤ ꯇꯧꯕꯤꯌꯨ: {url}",
    native: "ꯑꯦꯞ ꯑꯃꯒꯤ ꯈꯨꯠꯊꯥꯡꯗ ꯁꯦꯌꯔ ꯇꯧꯕꯤꯌꯨ"
  },
  lightbox: {
    viewer: "ꯐꯣꯇꯣ ꯌꯦꯡꯅꯕ ꯁ꯭ꯀ꯭ꯔꯤꯟ",
    viewerOf: "{label}: ꯐꯣꯇꯣ ꯌꯦꯡꯅꯕ ꯁ꯭ꯀ꯭ꯔꯤꯟ",
    position: "{count}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ {n}",
    announce: "ꯐꯣꯇꯣ {count}ꯒꯤ ꯃꯅꯨꯡꯗꯒꯤ ꯐꯣꯇꯣ {n}",
    close: "ꯊꯤꯡꯖꯤꯟꯕꯤꯌꯨ",
    previous: "ꯃꯃꯥꯡꯒꯤ ꯐꯣꯇꯣ",
    next: "ꯃꯊꯪꯒꯤ ꯐꯣꯇꯣ"
  },
  retryAfter: {
    seconds: { one: "ꯁꯦꯀꯦꯟꯗ {count}", other: "ꯁꯦꯀꯦꯟꯗ {count}" },
    minutes: { one: "ꯃꯤꯅꯤꯠ {count} ꯔꯣꯝ", other: "ꯃꯤꯅꯤꯠ {count} ꯔꯣꯝ" },
    hours: { one: "ꯄꯨꯡ {count} ꯔꯣꯝ", other: "ꯄꯨꯡ {count} ꯔꯣꯝ" }
  }
};
