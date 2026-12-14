import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece } from '@/models/Timepiece';
import { Category } from '@/models/Category';
import { WatchCategory } from '@/models/WatchCategory';
import { formatINR } from '@/lib/currency';
import { parseBudgetAndTokens } from '@/lib/searchTimepieces';
import { HighlightBadgeConfig, normalizeHighlightBadge } from '@/lib/highlightBadge';

export interface Product {
  id: string;
  name: string;
  brand: string;
  watchCategorySlug?: string;
  categorySlug?: string;
  categoryName?: string;
  subCategorySlug?: string;
  subCategoryName?: string;
  image: string;
  description: string;
  tagline?: string;
  price?: string;
  rawPrice?: number;
  originalPrice?: number;
  slug?: string;
  href?: string;
  status?: string;
  highlightBadge?: HighlightBadgeConfig;
}

export interface CatalogQueryOptions {
  page?: number;
  limit?: number;
  category?: string;
  sub?: string;
  brand?: string;
  status?: string;
  sort?: string;
  search?: string;
}

export interface CatalogQueryResult {
  products: Product[];
  totalCount: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

export { normalizeProductImageUrl } from '@/lib/imageUrl';
import { normalizeProductImageUrl } from '@/lib/imageUrl';
import { healTimepieceDataUriImages } from '@/lib/productMedia';

export const BENCHMARK_PRODUCT: Product = {
  id: 'p1-benchmark',
  name: 'Rolex Cosmograph Daytona',
  brand: 'Rolex',
  watchCategorySlug: 'rolex',
  categorySlug: 'pre-owned',
  categoryName: 'Pre-Owned',
  subCategorySlug: 'pre-owned-mens-collection',
  subCategoryName: "Men's Collection",
  image: '/assets/categories-i1.png',
  description: 'Precision engineered for those who value every second.',
  price: '₹ 20,00,000',
  rawPrice: 2000000,
  href: '/timepiece',
  status: 'active',
};

export const FALLBACK_CATALOG_PRODUCTS: Product[] = [
  {
    id: 'p2',
    name: 'Omega Speedmaster Professional',
    brand: 'Omega',
    watchCategorySlug: 'omega',
    categorySlug: 'pre-owned',
    categoryName: 'Pre-Owned',
    subCategorySlug: 'pre-owned-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i2.png',
    description: 'Legendary chronograph tested under the most demanding conditions.',
    price: '₹ 9,20,000',
    rawPrice: 920000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p3',
    name: 'Casio G-Shock MR-G Titanium',
    brand: 'Casio',
    watchCategorySlug: 'casio',
    categorySlug: 'new-watches',
    categoryName: 'New Watches',
    subCategorySlug: 'new-watches-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i3.png',
    description: 'Ultra-tough titanium exterior paired with master artisan craftsmanship.',
    price: '₹ 4,10,000',
    rawPrice: 410000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p4',
    name: 'Eaz Nexora Celestial Tourbillon',
    brand: 'Eaz Nexora',
    watchCategorySlug: 'eaz-nexora',
    categorySlug: 'pre-owned',
    categoryName: 'Pre-Owned',
    subCategorySlug: 'pre-owned-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i4.png',
    description: 'Architectural dial symmetry with flawless finishing and regal presence.',
    price: '₹ 18,80,000',
    rawPrice: 1880000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p5',
    name: 'Rolex Submariner Date',
    brand: 'Rolex',
    watchCategorySlug: 'rolex',
    categorySlug: 'pre-owned',
    categoryName: 'Pre-Owned',
    subCategorySlug: 'pre-owned-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i1.png',
    description: 'The definitive diver reference crafted with timeless monobloc proportion.',
    price: '₹ 15,20,000',
    rawPrice: 1520000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p6',
    name: 'Omega Seamaster Aqua Terra',
    brand: 'Omega',
    watchCategorySlug: 'omega',
    categorySlug: 'new-watches',
    categoryName: 'New Watches',
    subCategorySlug: 'new-watches-womens-collection',
    subCategoryName: "Women's Collection",
    image: '/assets/categories-i2.png',
    description: 'A tribute to rich maritime heritage with clean horizontal teak dials.',
    price: '₹ 7,80,000',
    rawPrice: 780000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p7',
    name: 'Casio Edifice Premium Chrono',
    brand: 'Casio',
    watchCategorySlug: 'casio',
    categorySlug: 'new-watches',
    categoryName: 'New Watches',
    subCategorySlug: 'new-watches-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i3.png',
    description: 'High-octane motorsport aesthetic with razor-sharp index detailing.',
    price: '₹ 2,95,000',
    rawPrice: 295000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p8',
    name: 'Eaz Nexora Chrono Sovereign',
    brand: 'Eaz Nexora',
    watchCategorySlug: 'eaz-nexora',
    categorySlug: 'vintage-watches',
    categoryName: 'Vintage Watches',
    subCategorySlug: 'vintage-watches-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i4.png',
    description: 'Complex skeletonized balance mechanism reflecting pure haute horlogerie.',
    price: '₹ 21,50,000',
    rawPrice: 2150000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p9',
    name: 'Rolex Datejust 41 Fluted',
    brand: 'Rolex',
    watchCategorySlug: 'rolex',
    categorySlug: 'pre-owned',
    categoryName: 'Pre-Owned',
    subCategorySlug: 'pre-owned-womens-collection',
    subCategoryName: "Women's Collection",
    image: '/assets/categories-i1.png',
    description: 'Distinctive fluted bezel in white gold with legendary jubilee links.',
    price: '₹ 14,10,000',
    rawPrice: 1410000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p10',
    name: 'Omega Constellation Co-Axial',
    brand: 'Omega',
    watchCategorySlug: 'omega',
    categorySlug: 'vintage-watches',
    categoryName: 'Vintage Watches',
    subCategorySlug: 'vintage-watches-womens-collection',
    subCategoryName: "Women's Collection",
    image: '/assets/categories-i2.png',
    description: 'Dramatic and enduring design characterized by its iconic side claws.',
    price: '₹ 11,60,000',
    rawPrice: 1160000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p11',
    name: 'Casio Oceanus Manta Slim',
    brand: 'Casio',
    watchCategorySlug: 'casio',
    categorySlug: 'pre-owned',
    categoryName: 'Pre-Owned',
    subCategorySlug: 'pre-owned-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i3.png',
    description: 'Zaratsu polished titanium case with deep sapphire bezel accents.',
    price: '₹ 3,60,000',
    rawPrice: 360000,
    href: '/timepiece',
    status: 'active',
  },
  {
    id: 'p12',
    name: 'Eaz Nexora Apex Skeleton',
    brand: 'Eaz Nexora',
    watchCategorySlug: 'eaz-nexora',
    categorySlug: 'new-watches',
    categoryName: 'New Watches',
    subCategorySlug: 'new-watches-mens-collection',
    subCategoryName: "Men's Collection",
    image: '/assets/categories-i4.png',
    description: 'Avant-garde openwork mechanics engineered for discerning collectors.',
    price: '₹ 26,00,000',
    rawPrice: 2600000,
    href: '/timepiece',
    status: 'active',
  },
];

function getFallbackCatalogResult(options: CatalogQueryOptions): CatalogQueryResult {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(options.limit) || 12));
  const categoryParam = options.category?.trim().toLowerCase();
  const subParam = options.sub?.trim().toLowerCase();
  const brandParam = options.brand?.trim().toLowerCase();
  const sortParam = options.sort || 'newest';

  const fullFallback = [BENCHMARK_PRODUCT, ...FALLBACK_CATALOG_PRODUCTS];

  let filtered = fullFallback.filter((product) => {
    // 0. Default view: If no category/sub filter, show active items
    if (!categoryParam && !subParam) {
      if (product.status === 'sold') return false;
    }

    // 1. Category Filter
    if (
      categoryParam &&
      categoryParam !== 'all' &&
      categoryParam !== 'all-watches' &&
      categoryParam !== 'all watches'
    ) {
      const pCat = (product.categorySlug || '').toLowerCase();
      const pCatName = (product.categoryName || '').toLowerCase();
      const isTargetSold = categoryParam.includes('sold');
      const isTargetPreOwned = categoryParam.includes('pre-owned') || categoryParam.includes('preowned');

      const matchesCat =
        pCat === categoryParam ||
        pCatName === categoryParam ||
        pCat.replace(/\s+/g, '-') === categoryParam.replace(/\s+/g, '-') ||
        (isTargetSold && (product.status === 'sold' || pCat.includes('sold'))) ||
        (isTargetPreOwned && (pCat.includes('pre-owned') || pCat.includes('preowned') || product.status === 'active'));

      if (!matchesCat) return false;
    }

    // 2. Subcategory Filter
    if (subParam && subParam !== 'all') {
      const pSub = (product.subCategorySlug || '').toLowerCase();
      const pSubName = (product.subCategoryName || '').toLowerCase();
      const isTargetMen = subParam.includes('men') && !subParam.includes('women');
      const isTargetWomen = subParam.includes('women') || subParam.includes('ladies');

      const matchesSub =
        pSub === subParam ||
        pSubName === subParam ||
        pSub.replace(/\s+/g, '-') === subParam.replace(/\s+/g, '-') ||
        (isTargetMen && (pSub.includes('men') || pSubName.includes('men'))) ||
        (isTargetWomen && (pSub.includes('women') || pSubName.includes('women')));

      if (!matchesSub) return false;
    }

    // 3. Brand Filter
    if (brandParam && brandParam !== 'all') {
      const brand = (product.brand || '').toLowerCase();
      const name = (product.name || '').toLowerCase();
      const watchCat = (product.watchCategorySlug || '').toLowerCase();

      const matchesBrand =
        brand === brandParam ||
        watchCat === brandParam ||
        name.includes(brandParam) ||
        brandParam.includes(brand) ||
        brandParam.replace(/\s+/g, '-') === watchCat;

      if (!matchesBrand) return false;
    }

    return true;
  });

  if (sortParam === 'price-asc') {
    filtered.sort((a, b) => (a.rawPrice || 0) - (b.rawPrice || 0));
  } else if (sortParam === 'price-desc' || sortParam === 'most-rare') {
    filtered.sort((a, b) => (b.rawPrice || 0) - (a.rawPrice || 0));
  }

  const totalCount = filtered.length;
  const paginated = filtered.slice((page - 1) * limit, page * limit);

  return {
    products: paginated,
    totalCount,
    page,
    totalPages: Math.ceil(totalCount / limit) || 1,
    hasMore: page * limit < totalCount,
  };
}

export async function fetchCatalogProducts(options: CatalogQueryOptions = {}): Promise<CatalogQueryResult> {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.max(1, Math.min(50, Number(options.limit) || 12));
  const categoryParam = options.category?.trim();
  const subParam = options.sub?.trim();
  const brandParam = options.brand?.trim();
  const statusParam = options.status?.trim();
  const searchParam = options.search?.trim();
  const sortParam = options.sort || 'newest';

  try {
    await connectToDatabase();

    // Ensure models are initialized in Mongoose
    void Category;
    void WatchCategory;
    void Timepiece;

    const filter: any = {};

    // 1. Status Filter
    if (statusParam && statusParam !== 'all') {
      filter.status = statusParam;
    } else if (categoryParam?.toLowerCase().includes('sold') || subParam?.toLowerCase().includes('sold')) {
      filter.status = 'sold';
    } else {
      // By default in catalog collections, show both active pieces and acquired references
      filter.status = { $in: ['active', 'sold'] };
    }

    // 2. Category Filter
    const cleanCat = categoryParam?.toLowerCase();
    const isAllWatchesView =
      !cleanCat || cleanCat === 'all' || cleanCat === 'all-watches' || cleanCat === 'all watches';

    if (isAllWatchesView) {
      // Include all non-draft watches (active + sold) unless explicitly excluded from All Watches
      if (!subParam) {
        filter.includeInAllWatches = { $ne: false };
      }
    } else if (categoryParam) {
      const catDoc = (await Category.findOne({
        $or: [
          { slug: cleanCat },
          { slug: cleanCat.replace(/\s+/g, '-') },
          { name: { $regex: new RegExp(`^${categoryParam}$`, 'i') } },
        ],
      }).lean()) as any;

      if (catDoc) {
        filter.category = catDoc._id;
      } else if (cleanCat?.includes('sold')) {
        filter.status = 'sold';
      }
    }

    // 3. SubCategory Filter
    if (subParam && subParam !== 'all') {
      const cleanSub = subParam.toLowerCase();
      const isMen = cleanSub.includes('men') && !cleanSub.includes('women');
      const isWomen = cleanSub.includes('women') || cleanSub.includes('ladies');

      const directSubDoc = (await Category.findOne({
        $or: [
          { slug: cleanSub },
          { slug: cleanSub.replace(/\s+/g, '-') },
          { name: { $regex: new RegExp(`^${subParam}$`, 'i') } },
        ],
      }).lean()) as any;

      if (directSubDoc) {
        filter.subCategory = directSubDoc._id;
      } else if (isMen || isWomen) {
        const regex = isWomen ? /women|ladies/i : /men/i;
        const matchingSubs = await Category.find({
          $or: [{ name: regex }, { slug: regex }],
        }).distinct('_id');

        if (matchingSubs.length > 0) {
          filter.subCategory = { $in: matchingSubs };
        }
      }
    }

    // 4. Brand / WatchCategory Filter
    if (brandParam && brandParam !== 'ALL' && brandParam !== 'all') {
      const cleanBrand = brandParam.toLowerCase();
      const watchCatDoc = (await WatchCategory.findOne({
        $or: [
          { slug: cleanBrand },
          { slug: cleanBrand.replace(/\s+/g, '-') },
          { name: { $regex: new RegExp(`^${brandParam}$`, 'i') } },
        ],
      }).lean()) as any;

      const brandRegex = new RegExp(`^${brandParam.trim()}$`, 'i');
      const brandPartialRegex = new RegExp(brandParam.trim(), 'i');

      if (watchCatDoc) {
        filter.$or = [
          { watchCategory: watchCatDoc._id },
          { brand: brandRegex },
          { name: brandPartialRegex },
        ];
      } else {
        filter.$or = [
          { brand: brandRegex },
          { name: brandPartialRegex },
        ];
      }
    }

    // 4b. Smart Multi-Token Search Filter (when arriving from Header Search)
    if (searchParam) {
      const { maxBudget, tokens } = parseBudgetAndTokens(searchParam);
      if (maxBudget !== null) {
        filter.price = { $gt: 0, $lte: maxBudget };
      }
      if (tokens.length > 0) {
        filter.$and = tokens.map((token) => {
          const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const rx = new RegExp(escaped, 'i');
          return {
            $or: [
              { name: rx },
              { brand: rx },
              { model: rx },
              { reference: rx },
              { sku: rx },
              { tagline: rx },
              { minorSpecs: rx },
              { 'keySpecs.value': rx },
              { heritageHeadline: rx },
              { heritageStory: rx },
            ],
          };
        });
      }
    }

    // 5. Sorting: Prioritize active pieces first, then apply user-selected sort
    let sortObj: any = { status: 1, createdAt: -1, _id: -1 };
    if (sortParam === 'price-asc') {
      sortObj = { status: 1, price: 1, createdAt: -1 };
    } else if (sortParam === 'price-desc' || sortParam === 'most-rare') {
      sortObj = { status: 1, price: -1, createdAt: -1 };
    }

    const totalCount = await Timepiece.countDocuments(filter);
    const rawDocs = await Timepiece.find(filter)
      .select('name slug brand model price originalPrice images minorSpecs tagline category subCategory watchCategory highlightBadge status createdAt')
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('watchCategory', 'name slug')
      .sort(sortObj)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const mappedProducts: Product[] = await Promise.all(
      rawDocs.map(async (p: any) => {
        const healedImages = await healTimepieceDataUriImages(p._id, p.images);
        const primaryImg = healedImages[0] || '/logo.png';
        return {
          id: String(p._id),
          name: p.name,
          brand: p.watchCategory?.name || p.brand || p.category?.name || 'Horologe',
          watchCategorySlug: p.watchCategory?.slug || '',
          categorySlug: p.category?.slug || '',
          categoryName: p.category?.name || '',
          subCategorySlug: p.subCategory?.slug || '',
          subCategoryName: p.subCategory?.name || '',
          image: normalizeProductImageUrl(primaryImg),
          description:
            p.tagline ||
            (p.minorSpecs && p.minorSpecs.length > 0
              ? p.minorSpecs.join(' | ')
              : 'Certified luxury timepiece.'),
          price:
            p.status === 'sold'
              ? (p.price === 0 ? 'Acquired — Archive Valuation' : 'ACQUIRED')
              : (p.price === 0 ? 'Price Upon Request' : formatINR(p.price, false)),
          rawPrice: p.price,
          href: `/timepiece/${p.slug}`,
          status: p.status || (p.price === 0 ? 'sold' : 'active'),
          highlightBadge: p.highlightBadge?.enabled
            ? normalizeHighlightBadge(p.highlightBadge)
            : undefined,
        };
      })
    );

    if (totalCount > 0 || mappedProducts.length > 0) {
      return {
        products: mappedProducts,
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit) || 1,
        hasMore: page * limit < totalCount,
      };
    }
  } catch (err) {
    console.error('[FETCH_CATALOG_PRODUCTS_ERROR]:', err);
  }

  // Graceful fallback for initial zero-record DB or offline/dev environment
  return getFallbackCatalogResult(options);
}

/**
 * Server-side helper to fetch up to `limit` real watches for the Homepage Featured section.
 * Filters out placeholder images, prioritizing:
 * 1. isFeatured: true
 * 2. status: 'active'
 * 3. createdAt desc
 */
export async function getHomepageFeaturedTimepieces(limit = 8): Promise<Product[]> {
  try {
    await connectToDatabase();
    void Category;
    void WatchCategory;
    void Timepiece;

    const filter: any = {
      status: { $in: ['active', 'sold'] },
      'images.0': {
        $exists: true,
        $nin: ['', '/logo.png', 'logo.png'],
        $not: /placeholder|logo\.png/i,
      },
    };

    const rawDocs = await Timepiece.find(filter)
      .select('name slug brand model price originalPrice images minorSpecs tagline category subCategory watchCategory isFeaturedShowcase isFeatured highlightBadge status createdAt')
      .populate('category', 'name slug')
      .populate('subCategory', 'name slug')
      .populate('watchCategory', 'name slug')
      .sort({
        isFeaturedShowcase: -1,
        isFeatured: -1,
        status: 1, // 'active' precedes 'sold' alphabetically
        createdAt: -1,
        _id: -1,
      })
      .limit(Math.max(limit * 4, 32))
      .lean();

    const validDocs = rawDocs.filter((p: any) => {
      const img = p.images && p.images[0] ? String(p.images[0]).trim() : '';
      const normalized = normalizeProductImageUrl(img);
      return normalized && normalized !== '/logo.png' && !normalized.includes('placeholder');
    });

    validDocs.sort((a: any, b: any) => {
      // 1. Watches explicitly toggled isFeatured / isFeaturedShowcase in Admin first
      const aFeatured = Boolean(a.isFeaturedShowcase || a.isFeatured);
      const bFeatured = Boolean(b.isFeaturedShowcase || b.isFeatured);
      if (aFeatured !== bFeatured) return aFeatured ? -1 : 1;

      // 2. Active PRE-OWNED watches next
      const aActive = a.status === 'active';
      const bActive = b.status === 'active';
      if (aActive !== bActive) return aActive ? -1 : 1;

      // 3. Top photographed vault pieces by createdAt desc
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    const chosen = validDocs.slice(0, limit);

    return Promise.all(
      chosen.map(async (p: any) => {
        const healedImages = await healTimepieceDataUriImages(p._id, p.images);
        const rawPrice = typeof p.price === 'number' ? p.price : 0;
        const brand = p.watchCategory?.name || p.brand || p.category?.name || 'Horologe';
        const tagline = p.tagline || (p.minorSpecs && p.minorSpecs.length > 0 ? p.minorSpecs.join(' · ') : 'Certified Haute Horlogerie');
        const image = normalizeProductImageUrl(healedImages[0] ? healedImages[0] : '/logo.png');
        const status = p.status || (rawPrice === 0 ? 'sold' : 'active');

        let displayPrice = '';
        if (status === 'sold') {
          displayPrice = rawPrice === 0 ? 'Acquired — Archive Valuation' : 'ACQUIRED';
        } else {
          displayPrice = rawPrice === 0 ? 'Price Upon Request' : formatINR(rawPrice, false);
        }

        return {
          id: String(p._id),
          name: p.name,
          brand,
          watchCategorySlug: p.watchCategory?.slug || '',
          categorySlug: p.category?.slug || '',
          categoryName: p.category?.name || '',
          subCategorySlug: p.subCategory?.slug || '',
          subCategoryName: p.subCategory?.name || '',
          image,
          description: tagline,
          tagline,
          price: displayPrice,
          rawPrice,
          originalPrice: p.originalPrice,
          slug: p.slug,
          href: p.slug ? `/timepiece/${p.slug}` : '/timepiece',
          status,
          highlightBadge: p.highlightBadge?.enabled
            ? normalizeHighlightBadge(p.highlightBadge)
            : undefined,
        };
      })
    );
  } catch (error) {
    console.error('[GET_HOMEPAGE_FEATURED_TIMEPIECES_ERROR]:', error);
    return [];
  }
}
