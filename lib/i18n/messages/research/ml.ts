import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const ml: Translation<typeof en> = {
  metaTitle: "ഗവേഷണ മേഖലകൾ",
  metaDescription: "കേന്ദ്രം പ്രവർത്തിക്കുന്ന മേഖലകൾ, ഓരോന്നിലും നടക്കുന്ന പദ്ധതികൾ, അവയിലെല്ലാം പ്രവർത്തിക്കുന്ന വ്യക്തികൾ.",
  crumb: "ഗവേഷണം",
  eyebrow: "ഗവേഷണം",
  title: "ഗവേഷണ മേഖലകൾ",
  noun: { singular: "ഗവേഷണ മേഖല", plural: "ഗവേഷണ മേഖലകൾ" },
  emptyTitle: "കാണിക്കാൻ ഗവേഷണ മേഖലകളൊന്നുമില്ല",
  emptyText: "ഇപ്പോൾ കാണിക്കാൻ ഗവേഷണ മേഖലകളൊന്നുമില്ല.",
  projectCount: { one: "{count} പദ്ധതി", other: "{count} പദ്ധതികൾ" },
  publicationCount: { one: "{count} പ്രസിദ്ധീകരണം", other: "{count} പ്രസിദ്ധീകരണങ്ങൾ" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "പദ്ധതികൾ",
    publications: "പ്രസിദ്ധീകരണങ്ങൾ",
    explore: "ഈ മേഖല അടുത്തറിയുക"
  },
};
