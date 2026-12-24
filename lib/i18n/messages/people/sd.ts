import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const sd: Translation<typeof en> = {
  metaTitle: "ماڻهو",
  metaDescription:
    "Centre of Excellence جو تدريسي عملو، سائنسدان، محقق، شاگرد، عملو، مهمان ۽ اڳوڻا ميمبر، سندن تحقيقي دلچسپين ۽ اشاعتن سميت.",
  eyebrow: "فهرست",
  title: "ماڻهو",
  description:
    "مرڪز جا محقق، شاگرد ۽ عملو، ۽ اهي اڳوڻا ميمبر جن هتي جو ڪم اڏيو. نالي سان ڳوليو، يا ڪردار، شعبي يا تحقيقي دلچسپيءَ سان فهرست کي محدود ڪريو.",
  directory: {
    filterLabel: "فهرست کي فلٽر ڪريو",
    searchLabel: "ماڻهن کي نالي، ڪردار، شعبي يا تحقيقي دلچسپيءَ سان ڳوليو",
    searchPlaceholder: "ماڻهو ڳوليو",
    role: "ڪردار",
    allRoles: "سڀ ڪردار",
    department: "شعبو",
    allDepartments: "سڀ شعبا",
    interest: "تحقيقي دلچسپي",
    allInterests: "سڀ تحقيقي دلچسپيون",
    kindOption: "{label} ({count})",
    noneMatch: "ڪو به ماڻهو نه مليو",
    noneMatchFiltered: "انهن فلٽرن سان ڪو به ماڻهو نه مليو",
    matched: { one: "ملندڙ: {total} مان {count}", other: "ملندڙ: {total} مان {count}" },
    everyone: { one: "{count} شخص", other: "{count} ماڻهو" },
    clearAll: "سڀ فلٽر صاف ڪريو",
    truncated: "هيءَ فهرست هڪ ڀيري ۾ وڌ ۾ وڌ {cap} پروفائل لوڊ ڪري ٿي. جيڪو ماڻهو هتي نظر نٿو اچي، ان کي ڳولا يا فلٽر سان ڳوليو.",
    truncatedOmitted: {
      one: "هيءَ فهرست هڪ ڀيري ۾ وڌ ۾ وڌ {cap} پروفائل لوڊ ڪري ٿي، ان ڪري {count} ٻيو شخص هتي درج ناهي. جيڪو ماڻهو هتي نظر نٿو اچي، ان کي ڳولا يا فلٽر سان ڳوليو.",
      other:
        "هيءَ فهرست هڪ ڀيري ۾ وڌ ۾ وڌ {cap} پروفائل لوڊ ڪري ٿي، ان ڪري {count} ٻيا ماڻهو هتي درج ناهن. جيڪو ماڻهو هتي نظر نٿو اچي، ان کي ڳولا يا فلٽر سان ڳوليو."
    },
    emptyFiltered: "انهن فلٽرن سان ڪو به ماڻهو نه مليو",
    emptyFilteredText: "ننڍي ڳولا ڪري ڏسو، يا سڄي فهرست ڏسڻ لاءِ فلٽر صاف ڪريو.",
    empty: "اڃا ڪو به پروفائل شايع نه ٿيو آهي",
    emptyText: "ماڻهو تڏهن هتي ظاهر ٿيندا جڏهن سندن پروفائل شايع ٿيندا."
  }
};
