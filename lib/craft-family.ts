import { KALAVIGYAN_ORIGIN } from "@/lib/kalavigyan-pages";
import { CRAFT_CATEGORY_SHEETS } from "@/lib/media/craft-sheets";
import { z } from "@/lib/zod";

export interface CraftFamily {
  slug: string;
  title: string;
}

export interface CraftFamilyName {
  short: string;
  title: string;
}

export const CRAFT_FAMILIES: readonly CraftFamily[] = CRAFT_CATEGORY_SHEETS.map((sheet) => ({
  slug: sheet.slug,
  title: sheet.category
}));

export const CRAFT_FAMILY_SLUGS: readonly string[] = CRAFT_FAMILIES.map((family) => family.slug);

export const KALAVIGYAN_CATEGORIES: Readonly<Record<string, string>> = {
  textile: "Textiles-Based-Craft-Category",
  metal: "Metal-Craft-Category",
  stone: "Stone-Craft-Category",
  wood: "Wood-Craft-Category",
  leather: "Leather-Craft-Category",
  "natural-fibre": "Natural-Fibre-Grass-Work",
  mud: "Mud-Based-Craft-Category",
  paper: "Paper-Craft-Category",
  miscellaneous: "Miscellaneous"
};

export function kalaVigyanCategoryHref(slug: string): string | null {
  const category = KALAVIGYAN_CATEGORIES[slug];
  return category ? `${KALAVIGYAN_ORIGIN}/categories/${category}` : null;
}

export function isCraftFamily(value: unknown): value is string {
  return typeof value === "string" && CRAFT_FAMILY_SLUGS.includes(value);
}

export function craftFamilyField() {
  return z
    .string()
    .refine(isCraftFamily, "Choose one of the nine craft families, or none.")
    .nullable()
    .optional();
}

export function craftFamilyName(
  names: Readonly<Record<string, CraftFamilyName | undefined>>,
  slug: string | null | undefined
): CraftFamilyName | null {
  if (!slug || !isCraftFamily(slug)) return null;
  const named = names[slug];
  if (named) return named;
  const title = CRAFT_FAMILIES.find((family) => family.slug === slug)?.title ?? slug;
  return { short: title, title };
}
