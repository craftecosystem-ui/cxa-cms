import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/people/en";

export const ks: Translation<typeof en> = {
  metaTitle: "افراد",
  metaDescription:
    "Centre of Excellence ہٕنٛدؠ فیکلٹی ممبر، سائنسدان، محقق، طالب علم، عملہٕ، مہمان تہٕ سابق ممبر، " +
    "تِہٕنٛدین تحقیقی دلچسپین تہٕ مطبوعاتن سٟتؠ۔",
  eyebrow: "ڈائریکٹری",
  title: "افراد",
  description:
    "مرکزٕکؠ محقق، طالب علم تہٕ عملہٕ، تہٕ تِم سابق ممبر یِمو یہِ سورُے بنوو۔ ناوس سٟتؠ کٔرِو تلاش، یا عہدٕ، شعبہٕ یا تحقیقی دلچسپی مطٲبق کٔرِو فہرست محدود۔",
  directory: {
    filterLabel: "ڈائریکٹری فلٹر کٔرِو",
    searchLabel: "ناو، عہدٕ، شعبہٕ یا تحقیقی دلچسپی مطٲبق کٔرِو افراد تلاش",
    searchPlaceholder: "افراد تلاش کٔرِو",
    role: "عہدٕ",
    allRoles: "سٲری عہدٕ",
    department: "شعبہٕ",
    allDepartments: "سٲری شعبہٕ",
    interest: "تحقیقی دلچسپی",
    allInterests: "سٲری تحقیقی دلچسپیہِ",
    kindOption: "{label} ({count})",
    noneMatch: "کانٛہہ فرد چھُنہٕ مطٲبق",
    noneMatchFiltered: "یِمن فلٹرن مطٲبق چھُنہٕ کانٛہہ فرد",
    matched: { one: "مطٲبق: {total} منٛزٕ {count}", other: "مطٲبق: {total} منٛزٕ {count}" },
    everyone: { one: "{count} فرد", other: "{count} افراد" },
    clearAll: "سٲری فلٹر صاف کٔرِو",
    truncated: "یہِ ڈائریکٹری چھےٚ اکی وقتہٕ زیٛادٕ کھوتہٕ زیٛادٕ {cap} پروفائل لوڈ کران۔ یُس کانٛہہ نظر نہٕ یِیہِ، " +
    "تٔمِس ژھانٛڈنہٕ خٲطرٕ کٔرِو تلاش یا فلٹر استعمال۔",
    truncatedOmitted: {
      one: "یہِ ڈائریکٹری چھےٚ اکی وقتہٕ زیٛادٕ کھوتہٕ زیٛادٕ {cap} پروفائل لوڈ کران، تیٚلہِ چھُنہٕ {count} " +
      "مزید فرد یتہِ درٕج۔ یُس کانٛہہ نظر نہٕ یِیہِ، تٔمِس ژھانٛڈنہٕ خٲطرٕ کٔرِو تلاش یا فلٹر استعمال۔",
      other:
        "یہِ ڈائریکٹری چھےٚ اکی وقتہٕ زیٛادٕ کھوتہٕ زیٛادٕ {cap} پروفائل لوڈ کران، تیٚلہِ چھِنہٕ {count} " +
        "مزید افراد یتہِ درٕج۔ یُس کانٛہہ نظر نہٕ یِیہِ، تٔمِس ژھانٛڈنہٕ خٲطرٕ کٔرِو تلاش یا فلٹر استعمال۔"
    },
    emptyFiltered: "یِمن فلٹرن مطٲبق چھُنہٕ کانٛہہ فرد",
    emptyFilteredText: "تلاشس منٛز کم لفظ لیٚکھِو، یا پوٗرٕ ڈائریکٹری وُچھنہٕ خٲطرٕ کٔرِو فلٹر صاف۔",
    empty: "وُنی چھُنہٕ کانٛہہ پروفائل شایع کرنہٕ آمُت",
    emptyText: "افراد چھِ یتہِ تمہِ وِزِ نظر یِوان ییٚلہِ تِہٕنٛدؠ پروفائل شایع گژھان چھِ۔"
  },
  person: {
    notFound: "پروفائل چھُنہٕ میلان",
    notFoundText: "یہِ پروفائل چھُنہٕ دستیاب۔",
    portrait: "تصویر: {name}",
    contacts: "رٲبطہٕ تہٕ پروفائل: {name}",
    email: "ای میل: {name}",
    phone: "ٹیلی فون: {name}",
    website: "نِجی ویب سایٹ: {name}",
    linkedin: "LinkedIn پروفائل: {name}",
    scholar: "Google Scholar پروفائل: {name}",
    orcid: "ORCID ریکارڈ: {name}",
    github: "GitHub پروفائل: {name}",
    biography: "تعارف",
    interests: "تحقیقی دلچسپیہِ",
    publications: "مطبوعات",
    publicationsCount: { one: "{count} اشاعت، مصنفن منٛز {name}۔", other: "{count} مطبوعات، مصنفن منٛز {name}۔" },
    publicationsAll: { one: "مطبوعات فہرستس منٛز واحد اندراج", other: "مطبوعات فہرستس منٛز سٲری {count}" },
    publicationsShown: "یتھ فہرستس منٛز چھےٚ {count} منٛزٕ سارِوٕے کھوتہٕ نَوِ {shown} ہاونہٕ یِوان۔",
    publicationsEvery: "سٲری مطبوعات وُچھِو، مصنفن منٛز {name}",
    view: "وُچھِو",
    viewFor: "اشاعت: {title}",
    projects: "پروجیکٹ",
    projectsCount: {
      one: "{count} پروجیکٹ، یتھ پؠٹھ کٲم کرن وٲلین منٛز {name}۔",
      other: "{count} پروجیکٹ، یِمن پؠٹھ کٲم کرن وٲلین منٛز {name}۔"
    },
    projectsShown: "{count} پروجیکٹن منٛزٕ چھِ {shown} ہاونہٕ یِوان۔",
    projectsEvery: "ہر پروجیکٹ وُچھِو",
    talks: "تقریرہٕ تہٕ شرکت",
    talksText: "تقریبات، تقریر کرن وٲلین منٛز {name}۔",
    talksShown: "{count} تقریباتن منٛزٕ چھےٚ سارِوٕے کھوتہٕ نَوِ {shown} ہاونہٕ یِوان۔"
  }
};
