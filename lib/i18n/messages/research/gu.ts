import type { Translation } from "@/lib/i18n/messages/types";
import type { en } from "@/lib/i18n/messages/research/en";

export const gu: Translation<typeof en> = {
  metaTitle: "સંશોધન ક્ષેત્રો",
  metaDescription:
    "કેન્દ્ર જે ક્ષેત્રોમાં કામ કરે છે, દરેક ક્ષેત્રમાં ચાલતી પરિયોજનાઓ, અને આ બધાં ક્ષેત્રોમાં કામ કરતા લોકો.",
  crumb: "સંશોધન",
  eyebrow: "સંશોધન",
  title: "સંશોધન ક્ષેત્રો",
  noun: { singular: "સંશોધન ક્ષેત્ર", plural: "સંશોધન ક્ષેત્રો" },
  emptyTitle: "બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી",
  emptyText: "અત્યારે બતાવવા માટે કોઈ સંશોધન ક્ષેત્ર નથી.",
  projectCount: { one: "{count} પરિયોજના", other: "{count} પરિયોજનાઓ" },
  publicationCount: { one: "{count} પ્રકાશન", other: "{count} પ્રકાશનો" },
  areaDetail: "{projects}, {publications}",
  card: {
    projects: "પરિયોજનાઓ",
    publications: "પ્રકાશનો",
    explore: "આ ક્ષેત્ર જુઓ"
  },
};
