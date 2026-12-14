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
    name: 'All Watches',
    slug: 'all-watches',
    rank: 0,
    isTopCategory: true,
    status: 'active',
    subcategories: [],
  },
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
    subcategories: ["Men's Collection", "Women's Collection"],
  },
];

/**
 * Ensures that the default storefront categories and subcategories exist in MongoDB.
 * Idempotently verifies and registers root categories and their respective subcategories
 * without overwriting custom admin-created categories.
 */
export async function ensureDefaultCategories(): Promise<boolean> {
  try {
    let anyCreated = false;

    for (const item of DEFAULT_STOREFRONT_CATEGORIES) {
      // Find or create the root category
      let parent = await Category.findOne({
        $or: [
          { slug: item.slug },
          { name: { $regex: new RegExp(`^${item.name}$`, 'i') }, parentId: null },
        ],
      });

      if (!parent) {
        parent = await Category.create({
          name: item.name,
          slug: item.slug,
          parentId: null,
          rank: item.rank,
          isTopCategory: item.isTopCategory,
          status: item.status,
        });
        anyCreated = true;
      }

      let subRank = 1;
      for (const subName of item.subcategories) {
        const subSlug = `${parent.slug}-${subName
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')}`;

        const existingSub = await Category.findOne({
          $or: [
            { slug: subSlug },
            { name: { $regex: new RegExp(`^${subName}$`, 'i') }, parentId: parent._id },
          ],
        });

        if (!existingSub) {
          await Category.create({
            name: subName,
            slug: subSlug,
            parentId: parent._id,
            rank: subRank++,
            isTopCategory: false,
            status: 'active',
          });
          anyCreated = true;
        }
      }
    }

    return anyCreated;
  } catch (error) {
    console.error('[ENSURE_DEFAULT_CATEGORIES_ERROR]:', error);
    return false;
  }
}
