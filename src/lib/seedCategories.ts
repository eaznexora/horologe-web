import { Category } from '@/models/Category';

export interface DefaultCategorySeedItem {
  name: string;
  slug: string;
  rank: number;
  isTopCategory: boolean;
  status: 'active' | 'inactive';
  subcategories: string[];
}

export const DEFAULT_STOREFRONT_CATEGORIES: DefaultCategorySeedItem[] = [
  {
    name: 'Pre-Owned',
    slug: 'pre-owned',
    rank: 1,
    isTopCategory: true,
    status: 'active',
    subcategories: ["Men's Collection", "Women's Collection"],
  },
  {
    name: 'New Watches',
    slug: 'new-watches',
    rank: 2,
    isTopCategory: false,
    status: 'active',
    subcategories: ["Men's Collection", "Women's Collection"],
  },
  {
    name: 'Vintage Watches',
    slug: 'vintage-watches',
    rank: 3,
    isTopCategory: false,
    status: 'active',
    subcategories: ["Men's Collection", "Women's Collection"],
  },
  {
    name: 'Jewellery',
    slug: 'jewellery',
    rank: 4,
    isTopCategory: false,
    status: 'active',
    subcategories: [],
  },
  {
    name: 'Sold Watches',
    slug: 'sold-watches',
    rank: 5,
    isTopCategory: false,
    status: 'active',
    subcategories: [],
  },
];

/**
 * Ensures that the default storefront categories and subcategories exist in MongoDB.
 * If the collection has 0 documents, it automatically seeds all 5 primary root categories
 * and their respective subcategories with matching parentId links.
 * If categories already exist (countDocuments() > 0), it skips seeding immediately.
 */
export async function ensureDefaultCategories(): Promise<boolean> {
  try {
    const count = await Category.countDocuments();
    if (count > 0) {
      return false; // Already populated, skip to preserve admin changes
    }

    for (const item of DEFAULT_STOREFRONT_CATEGORIES) {
      const parent = await Category.create({
        name: item.name,
        slug: item.slug,
        parentId: null,
        rank: item.rank,
        isTopCategory: item.isTopCategory,
        status: item.status,
      });

      let subRank = 1;
      for (const subName of item.subcategories) {
        const subSlug = `${parent.slug}-${subName
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')}`;

        await Category.create({
          name: subName,
          slug: subSlug,
          parentId: parent._id,
          rank: subRank++,
          isTopCategory: false,
          status: 'active',
        });
      }
    }

    return true; // Newly seeded
  } catch (error) {
    console.error('[ENSURE_DEFAULT_CATEGORIES_ERROR]:', error);
    return false;
  }
}
