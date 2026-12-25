/**
 * KALAVIGYAN CRAFT PAGES THAT CARRY A MONOGRAPH — GENERATED. DO NOT EDIT BY HAND.
 *
 * Written by `npx tsx scripts/fetch-kalavigyan.ts` from KalaVigyan's public catalogue, after reading
 * each page. Of 464 crafts in the catalogue, 464 have a page and 34 of those have the science
 * written. scripts/build-craft-catalogue.ts reads it into lib/crafts/craft-catalogue.ts.
 */

export interface KalaVigyanPage {
  slug: string;
  name: string;
  /** A catalogue catch-all such as "Other stone carving", never matched by name. */
  catchAll: boolean;
}

export const KALAVIGYAN_ORIGIN = "https://kalavigyan.vercel.app";

export const KALAVIGYAN_SCIENCE_PAGES: readonly KalaVigyanPage[] = [
  { slug: "Agates-Of-Cambay", name: "Agates of Cambay", catchAll: false },
  { slug: "Agra-Marble-Inlay", name: "Agra Marble Inlay", catchAll: false },
  { slug: "Aranmula-Kannadi", name: "Aranmula Kannadi", catchAll: false },
  { slug: "Bagh-Prints-Of-Madhya-Pradesh", name: "Bagh Prints of Madhya Pradesh", catchAll: false },
  { slug: "Bagru-Hand-Block-Print", name: "Bagru Hand Block Print", catchAll: false },
  { slug: "Bamboo-Root-Carving", name: "Bamboo Root Carving", catchAll: false },
  { slug: "Bareilly-Cane-Bamboo-Craft", name: "Bareilly Cane & Bamboo Craft", catchAll: false },
  { slug: "Bastar-Dhokra", name: "Bastar Dhokra", catchAll: false },
  { slug: "Bidriware", name: "Bidriware", catchAll: false },
  { slug: "Blue-Pottery-Of-Jaipur", name: "Blue Pottery of Jaipur", catchAll: false },
  { slug: "Cane-Bamboo-Craft", name: "Cane & Bamboo Craft", catchAll: false },
  { slug: "Channapatna-Toys-Dolls", name: "Channapatna Toys & Dolls", catchAll: false },
  { slug: "Dabu-Hand-Block-Printing", name: "Dabu Hand Block Printing", catchAll: false },
  { slug: "Firozabad-Glass", name: "Firozabad Glass", catchAll: false },
  { slug: "Ghurni-Clay-Doll-Craft", name: "Ghurni Clay Doll Craft", catchAll: false },
  { slug: "Konark-Stone-Carving", name: "Konark Stone carving", catchAll: false },
  { slug: "Krishnanagar-Terracotta", name: "Krishnanagar Terracotta", catchAll: false },
  { slug: "Kutch-Ajrakh", name: "Kutch Ajrakh", catchAll: false },
  { slug: "Kutch-Bandhani", name: "Kutch Bandhani", catchAll: false },
  { slug: "Machilipatnam-Kalamkari", name: "Machilipatnam Kalamkari", catchAll: false },
  { slug: "Madhubani-Paintings", name: "Madhubani Paintings", catchAll: false },
  { slug: "Mahabalipuram-Stone-Sculpture", name: "Mahabalipuram Stone Sculpture", catchAll: false },
  { slug: "Meghalaya-Stone-Carving", name: "Meghalaya Stone Carving", catchAll: false },
  { slug: "Mud-Mirror-Work-Lippon-Painting", name: "Mud & Mirror Work (Lippon Painting)", catchAll: false },
  { slug: "Mysuru-Stone-Carving", name: "Mysuru Stone Carving", catchAll: false },
  { slug: "Nizamabad-Black-Pottery", name: "Nizamabad Black Pottery", catchAll: false },
  { slug: "Orissa-Pattachitra", name: "Orissa Pattachitra", catchAll: false },
  { slug: "Other-Stone-Carving", name: "Other Stone Carving", catchAll: true },
  { slug: "Sanganeri-Hand-Block-Printing", name: "Sanganeri Hand Block Printing", catchAll: false },
  { slug: "Stone-Others", name: "Others", catchAll: true },
  { slug: "Tikuli-Painting", name: "Tikuli Painting", catchAll: false },
  { slug: "Udayagiri-Wooden-Cutlery", name: "Udayagiri Wooden Cutlery", catchAll: false },
  { slug: "Uttarakhand-Ringal-Craft", name: "Uttarakhand Ringal Craft", catchAll: false },
  { slug: "Varanasi-Soft-Stone-Jali-Work", name: "Varanasi Soft Stone Jali Work", catchAll: false }
];
