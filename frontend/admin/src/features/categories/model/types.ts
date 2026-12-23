export type AdminSubcategory = { name: string; productCount: number };

export type AdminCategory = {
  slug: string;
  name: string;
  shortName: string;
  ageRange: string | null;
  isClothing: boolean;
  productCount: number;
  subcategories: AdminSubcategory[];
};

export type CategoryInput = {
  name: string;
  shortName: string;
  ageRange: string | null;
  isClothing: boolean;
  /** previousName: el nombre anterior si se renombró (sus productos pasan al nombre nuevo). */
  subcategories: Array<{ name: string; previousName?: string | null }>;
};
