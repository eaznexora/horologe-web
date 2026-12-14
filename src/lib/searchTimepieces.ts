import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece } from '@/models/Timepiece';
import { Category } from '@/models/Category';
import { WatchCategory } from '@/models/WatchCategory';
import { formatINR } from '@/lib/currency';
import { normalizeMediaUrl, normalizeProductImageUrl } from '@/lib/imageUrl';
import { HighlightBadgeConfig, normalizeHighlightBadge } from '@/lib/highlightBadge';

export interface SearchResultWatch {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  reference: string;
  image: string;
  price: number;
  formattedPrice: string;
  status: 'active' | 'sold';
  availabilityLabel: 'Available' | 'Reserved' | 'Sold';
  href: string;
  subtitle: string;
  highlightBadge?: HighlightBadgeConfig;
}

export interface SearchQueryResponse {
  success: true;
  query: string;
  isFallback: boolean;
  results: SearchResultWatch[];
  totalMatches: number;
  curated: SearchResultWatch[];
  fallbackResults: SearchResultWatch[];
  quickTags: string[];
}

export const SEARCH_QUICK_TAGS: string[] = [
  'Rolex Daytona',
  'Audemars Piguet',
  'Patek Philippe',
  'Datejust',
  'GMT-Master II',
  'Under ₹15L',
];

interface CachedWatchDoc {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  reference: string;
  sku: string;
  categoryName: string;
  subCategoryName: string;
  dialColor: string;
  material: string;
  year: string;
  minorSpecsText: string;
  descriptionText: string;
  image: string;
  price: number;
  formattedPrice: string;
  status: 'active' | 'sold';
  availabilityLabel: 'Available' | 'Reserved' | 'Sold';
  isFeaturedShowcase: boolean;
  subtitle: string;
  hasRealImage: boolean;
  highlightBadge?: HighlightBadgeConfig;
}

const CACHE_TTL_MS = 30_000;
let cachedWatches: CachedWatchDoc[] | null = null;
let cacheTimestamp = 0;

function extractSpecValue(
  keySpecs: Array<{ label?: string; value?: string }> | undefined,
  labelPattern: RegExp
): string {
  if (!Array.isArray(keySpecs)) return '';
  const hit = keySpecs.find((k) => k?.label && labelPattern.test(k.label));
  return hit?.value ? String(hit.value).trim() : '';
}

function toPublicResult(doc: CachedWatchDoc): SearchResultWatch {
  return {
    id: doc.id,
    slug: doc.slug,
    name: doc.name,
    brand: doc.brand,
    model: doc.model,
    reference: doc.reference,
    image: normalizeMediaUrl(doc.image, '/logo.png'),
    price: doc.price,
    formattedPrice: doc.formattedPrice,
    status: doc.status,
    availabilityLabel: doc.availabilityLabel,
    href: doc.slug ? `/timepiece/${doc.slug}` : '/collections',
    subtitle: doc.subtitle,
    ...(doc.highlightBadge ? { highlightBadge: doc.highlightBadge } : {}),
  };
}

async function getSearchIndex(): Promise<CachedWatchDoc[]> {
  const now = Date.now();
  if (cachedWatches && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedWatches;
  }

  await connectToDatabase();
  void Category;
  void WatchCategory;

  const rawDocs = await Timepiece.find({ status: { $in: ['active', 'sold'] } })
    .select(
      'name slug brand model reference sku images minorSpecs category subCategory watchCategory conditionBadge tagline heritageHeadline heritageStory keySpecs isFeaturedShowcase highlightBadge status price createdAt'
    )
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug')
    .populate('watchCategory', 'name slug')
    .sort({ isFeaturedShowcase: -1, status: 1, createdAt: -1 })
    .lean();

  const indexed: CachedWatchDoc[] = rawDocs.map((p: any) => {
    const rawPrice = typeof p.price === 'number' ? p.price : 0;
    const brandName = String(
      p.watchCategory?.name || p.brand || p.category?.name || 'Horologe Royale'
    ).trim();
    const rawPrimaryImage =
      Array.isArray(p.images) && p.images[0] ? String(p.images[0]).trim() : '';
    const safeImage = rawPrimaryImage.startsWith('data:image/')
      ? '/logo.png'
      : normalizeProductImageUrl(rawPrimaryImage || '/logo.png');
    const hasRealImage =
      Boolean(safeImage) &&
      safeImage !== '/logo.png' &&
      !safeImage.includes('placeholder');

    const status: 'active' | 'sold' = p.status === 'sold' ? 'sold' : 'active';
    const isReservedBadge =
      typeof p.conditionBadge === 'string' &&
      /reserved/i.test(p.conditionBadge);
    const availabilityLabel: 'Available' | 'Reserved' | 'Sold' =
      status === 'sold'
        ? 'Sold'
        : isReservedBadge
          ? 'Reserved'
          : 'Available';

    const formattedPrice =
      rawPrice > 0 ? formatINR(rawPrice, false) : 'Price on Request';

    const dialColor = extractSpecValue(p.keySpecs, /dial/i);
    const material = extractSpecValue(p.keySpecs, /material|case/i);
    const year = extractSpecValue(p.keySpecs, /year|circa|production/i);
    const minorSpecs = Array.isArray(p.minorSpecs)
      ? p.minorSpecs.filter(Boolean).map(String)
      : [];

    const specsJoined = Array.isArray(p.keySpecs)
      ? p.keySpecs
          .map((k: any) => `${k?.label || ''} ${k?.value || ''}`.trim())
          .join(' ')
      : '';

    const subtitle =
      minorSpecs.slice(0, 2).join(' · ') ||
      [material, dialColor].filter(Boolean).slice(0, 2).join(' · ') ||
      p.tagline ||
      'Certified Haute Horlogerie';

    return {
      id: String(p._id),
      slug: String(p.slug || ''),
      name: String(p.name || 'Certified Timepiece'),
      brand: brandName,
      model: String(p.model || p.name || ''),
      reference: String(p.reference || ''),
      sku: String(p.sku || ''),
      categoryName: String(p.category?.name || ''),
      subCategoryName: String(p.subCategory?.name || ''),
      dialColor,
      material,
      year,
      minorSpecsText: minorSpecs.join(' '),
      descriptionText: [
        p.tagline || '',
        p.heritageHeadline || '',
        p.heritageStory || '',
        specsJoined,
      ]
        .filter(Boolean)
        .join(' '),
      image: safeImage,
      price: rawPrice,
      formattedPrice,
      status,
      availabilityLabel,
      isFeaturedShowcase: Boolean(p.isFeaturedShowcase),
      subtitle,
      hasRealImage,
      highlightBadge: p.highlightBadge?.enabled
        ? normalizeHighlightBadge(p.highlightBadge)
        : undefined,
    };
  });

  cachedWatches = indexed;
  cacheTimestamp = now;
  return indexed;
}

export function parseBudgetAndTokens(rawQuery: string): {
  maxBudget: number | null;
  tokens: string[];
} {
  let working = rawQuery.toLowerCase();
  let maxBudget: number | null = null;

  const lakhMatch = working.match(/(?:under|below|<|<=)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:l|lac|lacs|lakh|lakhs)\b/i);
  if (lakhMatch) {
    maxBudget = Number(lakhMatch[1]) * 100_000;
    working = working.replace(lakhMatch[0], ' ');
  } else {
    const croreMatch = working.match(/(?:under|below|<|<=)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)\b/i);
    if (croreMatch) {
      maxBudget = Number(croreMatch[1]) * 10_000_000;
      working = working.replace(croreMatch[0], ' ');
    }
  }

  const tokens = working
    .replace(/₹/g, ' ')
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  return { maxBudget, tokens };
}

function scoreWatchForToken(doc: CachedWatchDoc, token: string): number {
  const refLower = doc.reference.toLowerCase();
  const skuLower = doc.sku.toLowerCase();
  const nameLower = doc.name.toLowerCase();
  const modelLower = doc.model.toLowerCase();
  const brandLower = doc.brand.toLowerCase();
  const catLower = `${doc.categoryName} ${doc.subCategoryName}`.toLowerCase();
  const minorLower = doc.minorSpecsText.toLowerCase();
  const specLower = `${doc.dialColor} ${doc.material} ${doc.year}`.toLowerCase();
  const descLower = doc.descriptionText.toLowerCase();

  if (refLower === token || skuLower === token) return 120;
  if (refLower.startsWith(token) || skuLower.startsWith(token)) return 95;
  if (modelLower.startsWith(token) || nameLower.startsWith(token)) return 80;
  if (brandLower.startsWith(token)) return 65;

  // Word-boundary prefix in name/model (e.g. "oak" in "Royal Oak", "datejust" in "Rolex Datejust")
  const words = `${nameLower} ${modelLower}`.split(/[\s\-_/]+/);
  if (words.some((w) => w.startsWith(token))) return 60;

  if (refLower.includes(token) || skuLower.includes(token)) return 55;
  if (nameLower.includes(token) || modelLower.includes(token)) return 45;
  if (brandLower.includes(token)) return 38;
  if (catLower.includes(token) || minorLower.includes(token)) return 26;
  if (specLower.includes(token)) return 20;
  if (descLower.includes(token)) return 10;

  return 0;
}

function getCuratedSlice(docs: CachedWatchDoc[], limit: number): SearchResultWatch[] {
  const sorted = [...docs].sort((a, b) => {
    if (a.hasRealImage !== b.hasRealImage) return a.hasRealImage ? -1 : 1;
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    if (a.isFeaturedShowcase !== b.isFeaturedShowcase) {
      return a.isFeaturedShowcase ? -1 : 1;
    }
    return 0;
  });
  return sorted.slice(0, limit).map(toPublicResult);
}

export async function searchTimepieces(
  rawQuery: string,
  limit = 8
): Promise<SearchQueryResponse> {
  const query = rawQuery.trim();
  const index = await getSearchIndex();

  if (!query) {
    return {
      success: true,
      query: '',
      isFallback: false,
      results: [],
      totalMatches: 0,
      curated: getCuratedSlice(index, 6),
      fallbackResults: [],
      quickTags: SEARCH_QUICK_TAGS,
    };
  }

  const { maxBudget, tokens } = parseBudgetAndTokens(query);

  const scored: Array<{ doc: CachedWatchDoc; score: number }> = [];
  const partialHits: Array<{ doc: CachedWatchDoc; score: number }> = [];

  for (const doc of index) {
    if (maxBudget !== null && (doc.price <= 0 || doc.price > maxBudget)) {
      continue;
    }

    if (tokens.length === 0) {
      // Price-only query like "Under ₹15L"
      const baseScore =
        (doc.status === 'active' ? 30 : 0) +
        (doc.isFeaturedShowcase ? 15 : 0) +
        (doc.hasRealImage ? 10 : 0);
      scored.push({ doc, score: baseScore });
      continue;
    }

    let totalScore = 0;
    let matchedCount = 0;
    for (const token of tokens) {
      const s = scoreWatchForToken(doc, token);
      if (s > 0) {
        matchedCount += 1;
        totalScore += s;
      }
    }

    const boost =
      (doc.status === 'active' ? 10 : 0) +
      (doc.isFeaturedShowcase ? 5 : 0) +
      (doc.hasRealImage ? 4 : 0);

    if (matchedCount === tokens.length) {
      scored.push({ doc, score: totalScore + boost });
    } else if (matchedCount > 0) {
      partialHits.push({ doc, score: totalScore + matchedCount * 10 + boost });
    }
  }

  if (scored.length > 0) {
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (maxBudget !== null) return b.doc.price - a.doc.price;
      return 0;
    });

    return {
      success: true,
      query,
      isFallback: false,
      results: scored.slice(0, limit).map((item) => toPublicResult(item.doc)),
      totalMatches: scored.length,
      curated: [],
      fallbackResults: [],
      quickTags: SEARCH_QUICK_TAGS,
    };
  }

  // Zero exact multi-token matches: never return an empty UI — provide closest curated pieces
  partialHits.sort((a, b) => b.score - a.score);
  const partialDocs = partialHits.slice(0, 6).map((p) => p.doc);
  const partialIds = new Set(partialDocs.map((d) => d.id));
  const curatedPool = getCuratedSlice(
    index.filter((d) => !partialIds.has(d.id)),
    6
  );

  const fallbackResults = [
    ...partialDocs.map(toPublicResult),
    ...curatedPool,
  ].slice(0, 6);

  return {
    success: true,
    query,
    isFallback: true,
    results: [],
    totalMatches: 0,
    curated: [],
    fallbackResults,
    quickTags: SEARCH_QUICK_TAGS,
  };
}
