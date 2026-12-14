import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import Papa from 'papaparse';
import { connectToDatabase } from '@/lib/mongodb';
import { Timepiece, IPillar, IKeySpec } from '@/models/Timepiece';
import { Category } from '@/models/Category';
import { WatchCategory } from '@/models/WatchCategory';
import { optimizeUploadedImageBuffer } from '@/lib/optimizeImage';
import { persistProductImageIfDataUri } from '@/lib/productMedia';
import { normalizeProductImageUrl } from '@/lib/imageUrl';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
// Max execution time for large imports & ZIP image extractions (5 minutes)
export const maxDuration = 300;

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parsePrice(raw: any): number | null {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (str === '' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'null') return null;
  // If price says "sold", treat as 0
  if (str.toLowerCase() === 'sold') return 0;
  const cleaned = str.replace(/[^0-9.]/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

const DEFAULT_PILLARS: IPillar[] = [
  {
    title: 'AUTHENTICATED PROVENANCE',
    description: 'Every timepiece is meticulously cataloged and verified through master horological inspection.',
  },
  {
    title: 'MASTER HOROLOGIST INSPECTION',
    description: 'Multi-point mechanical calibration guaranteeing precision timing and archival authenticity.',
  },
  {
    title: 'INSURED ARMORED DELIVERY',
    description: 'Priority white-glove transport with end-to-end discrete transit security across destinations.',
  },
];

function stringArrayEqual(a?: string[], b?: string[]): boolean {
  const arrA = Array.isArray(a) ? a : [];
  const arrB = Array.isArray(b) ? b : [];
  if (arrA.length !== arrB.length) return false;
  for (let i = 0; i < arrA.length; i++) {
    if (String(arrA[i] ?? '') !== String(arrB[i] ?? '')) return false;
  }
  return true;
}

function isTimepieceUnchanged(existing: any, payload: any): boolean {
  if (!existing) return false;
  const scalarFields = [
    'name',
    'slug',
    'brand',
    'model',
    'reference',
    'sku',
    'conditionBadge',
    'gradeBadge',
    'scopeBadge',
    'tagline',
    'heritageHeadline',
    'heritageStory',
    'status',
  ];
  for (const field of scalarFields) {
    if (String(existing[field] ?? '') !== String(payload[field] ?? '')) return false;
  }
  if (Number(existing.price) !== Number(payload.price)) return false;
  const exOrig = existing.originalPrice && existing.originalPrice > 0 ? Number(existing.originalPrice) : undefined;
  const payOrig = payload.originalPrice && payload.originalPrice > 0 ? Number(payload.originalPrice) : undefined;
  if (exOrig !== payOrig) return false;
  if (Boolean(existing.isFeaturedShowcase) !== Boolean(payload.isFeaturedShowcase)) return false;

  if (String(existing.category || '') !== String(payload.category || '')) return false;
  if (String(existing.subCategory || '') !== String(payload.subCategory || '')) return false;
  if (String(existing.watchCategory || '') !== String(payload.watchCategory || '')) return false;

  if (!stringArrayEqual(existing.images, payload.images)) return false;
  if (!stringArrayEqual(existing.minorSpecs, payload.minorSpecs)) return false;

  const exPillars = Array.isArray(existing.pillars) ? existing.pillars : [];
  if (exPillars.length !== payload.pillars.length) return false;
  for (let i = 0; i < exPillars.length; i++) {
    if (
      String(exPillars[i]?.title ?? '') !== String(payload.pillars[i]?.title ?? '') ||
      String(exPillars[i]?.description ?? '') !== String(payload.pillars[i]?.description ?? '')
    ) {
      return false;
    }
  }

  const exSpecs = Array.isArray(existing.keySpecs) ? existing.keySpecs : [];
  if (exSpecs.length !== payload.keySpecs.length) return false;
  for (let i = 0; i < exSpecs.length; i++) {
    if (
      String(exSpecs[i]?.label ?? '') !== String(payload.keySpecs[i]?.label ?? '') ||
      String(exSpecs[i]?.value ?? '') !== String(payload.keySpecs[i]?.value ?? '')
    ) {
      return false;
    }
  }

  const exSeo = existing.seo || {};
  const paySeo = payload.seo || {};
  if (
    String(exSeo.metaTitle ?? '') !== String(paySeo.metaTitle ?? '') ||
    String(exSeo.metaDescription ?? '') !== String(paySeo.metaDescription ?? '') ||
    String(exSeo.canonicalUrl ?? '') !== String(paySeo.canonicalUrl ?? '') ||
    !stringArrayEqual(exSeo.keywords, paySeo.keywords)
  ) {
    return false;
  }

  return true;
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    void Category;
    void WatchCategory;

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch (formErr: any) {
      console.error('[BULK_IMPORT_FORMDATA_PARSE_ERROR]:', formErr);
      const isSizeLimit =
        formErr?.message?.toLowerCase().includes('maxbodysize') ||
        formErr?.message?.toLowerCase().includes('limit') ||
        formErr?.message?.toLowerCase().includes('too large') ||
        formErr?.code === 'LIMIT_FILE_SIZE' ||
        formErr?.code === 'ERR_BODY_TOO_LARGE';
      return NextResponse.json(
        {
          success: false,
          error: isSizeLimit
            ? 'The uploaded archive exceeded the server body size limit. Please ensure the images ZIP is under 200MB.'
            : `Failed to parse upload FormData: ${formErr?.message || 'Payload was truncated or interrupted'}. Please verify your files and try again.`,
          details: formErr?.message || String(formErr),
        },
        { status: 400 }
      );
    }

    const csvFile = formData.get('csvFile') as File | null;
    const imagesZip = formData.get('imagesZip') as File | null;

    if (!csvFile) {
      return NextResponse.json(
        { success: false, error: 'A valid .csv spreadsheet file is required' },
        { status: 400 }
      );
    }

    // Step A: Index images in ZIP archive without decompressing/optimizing upfront
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const zipEntryMap = new Map<string, JSZip.JSZipObject>();
    const zipImageMap = new Map<string, string>();
    let imagesExtractedCount = 0;

    if (imagesZip && imagesZip.size > 0) {
      try {
        const zipArrayBuffer = await imagesZip.arrayBuffer();
        const zip = new JSZip();
        const zipContent = await zip.loadAsync(zipArrayBuffer);

        for (const entry of Object.values(zipContent.files)) {
          if (entry.dir) continue;
          const entryName = entry.name;

          // Ignore metadata, Mac artifacts, and hidden dotfiles
          if (
            entryName.includes('__MACOSX') ||
            entryName.startsWith('.') ||
            path.basename(entryName).startsWith('.')
          ) {
            continue;
          }

          const ext = path.extname(entryName).toLowerCase();
          if (!['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext)) {
            continue;
          }

          const baseFilename = path.basename(entryName).toLowerCase();
          if (!zipEntryMap.has(baseFilename)) {
            zipEntryMap.set(baseFilename, entry);
          }
        }
      } catch (zipErr: any) {
        console.error('Failed to parse images ZIP archive:', zipErr);
      }
    }

    // Step B: Parse CSV spreadsheet
    const csvText = await csvFile.text();
    const parsed = Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });

    if (parsed.errors && parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to parse CSV spreadsheet: ${parsed.errors[0].message}`,
        },
        { status: 400 }
      );
    }

    const rows = parsed.data;
    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'The provided CSV spreadsheet contains no data rows' },
        { status: 400 }
      );
    }

    // Pre-fetch categories, watch categories, and ALL existing timepieces in one batch
    const [allCategories, allWatchCategories, existingTimepiecesRaw] = await Promise.all([
      Category.find({}).lean(),
      WatchCategory.find({}).lean(),
      Timepiece.find({}).lean(),
    ]);

    const existingBySku = new Map<string, any>();
    const existingBySlug = new Map<string, any>();
    const existingSlugsSet = new Set<string>();

    for (const tp of existingTimepiecesRaw as any[]) {
      const skuKey = String(tp.sku || '').trim();
      if (skuKey && !existingBySku.has(skuKey)) {
        existingBySku.set(skuKey, tp);
      }
      const slugKey = String(tp.slug || '').trim().toLowerCase();
      if (slugKey) {
        existingSlugsSet.add(slugKey);
        if (!existingBySlug.has(slugKey)) {
          existingBySlug.set(slugKey, tp);
        }
      }
    }

    // Optimize & write ONLY unique ZIP entries actually referenced by the CSV (in bounded concurrency batches)
    if (zipEntryMap.size > 0) {
      const neededZipKeys = new Set<string>();
      for (const row of rows) {
        const directTokens = [
          row.image1 || row['Image 1'] || row['image 1'] || row.mainImage || row['Main Image'] || row['main_image'] || row.image || row.Image || '',
          row.image2 || row['Image 2'] || row['image 2'] || '',
          row.image3 || row['Image 3'] || row['image 3'] || '',
          row.image4 || row['Image 4'] || row['image 4'] || '',
          row.image5 || row['Image 5'] || row['image 5'] || '',
          row.image6 || row['Image 6'] || row['image 6'] || '',
        ]
          .map((t) => String(t).trim())
          .filter(Boolean);
        const delimTokens = (row.galleryImages || row['Gallery Images'] || row.images || row['Images'] || '')
          .split(/[|,]/)
          .map((s) => s.trim())
          .filter(Boolean);

        for (const token of [...directTokens, ...delimTokens]) {
          if (
            token.startsWith('/') ||
            token.startsWith('http://') ||
            token.startsWith('https://') ||
            token.startsWith('data:')
          ) {
            continue;
          }
          const baseKey = path.basename(token).toLowerCase();
          if (zipEntryMap.has(baseKey)) {
            neededZipKeys.add(baseKey);
          }
        }
      }

      const uniqueKeys = Array.from(neededZipKeys);
      const CONCURRENCY = 6;
      for (let k = 0; k < uniqueKeys.length; k += CONCURRENCY) {
        const chunk = uniqueKeys.slice(k, k + CONCURRENCY);
        await Promise.all(
          chunk.map(async (baseKey) => {
            const entry = zipEntryMap.get(baseKey);
            if (!entry) return;
            const origBase = path.basename(entry.name);
            const originalExt = path.extname(origBase);
            const baseWithoutExt = path
              .basename(origBase, originalExt)
              .replace(/[^a-zA-Z0-9._-]/g, '_');
            const rawBuffer = await entry.async('nodebuffer');
            const optimized = await optimizeUploadedImageBuffer(rawBuffer);
            const safeFilename = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${baseWithoutExt}${optimized.ext}`;
            const targetPath = path.join(uploadDir, safeFilename);
            await fs.promises.writeFile(/*turbopackIgnore: true*/ targetPath, optimized.buffer);
            zipImageMap.set(baseKey, `/uploads/products/${safeFilename}`);
            imagesExtractedCount++;
          })
        );
      }
    }

    let defaultParentCategory =
      allCategories.find((c: any) => !c.parentId && c.status === 'active') ||
      allCategories[0];

    // Ensure at least one default parent category exists in DB so category is never null
    if (!defaultParentCategory) {
      const createdRoot = await Category.findOneAndUpdate(
        { slug: 'pre-owned' },
        { name: 'Pre-Owned', slug: 'pre-owned', rank: 1, status: 'active', parentId: null },
        { upsert: true, new: true }
      );
      defaultParentCategory = createdRoot.toObject();
      allCategories.push(defaultParentCategory);
    }

    const unmatchedImagesSet = new Set<string>();
    const warnings: string[] = [];
    const skippedRows: Array<{ row: number; name: string; reason: string }> = [];
    const usedSlugs = new Set<string>();
    const bulkOperations: any[] = [];
    const queuedRowMeta: Array<{ row: number; name: string; action: 'create' | 'update' }> = [];
    let createdCount = 0;
    let updatedCount = 0;
    let unchangedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowIndex = i + 2; // Row number in CSV editor (1-based + 1 for header)

      // 1. Core Identity: Name / Title (REQUIRED)
      const rawName = (
        row.name ||
        row.title ||
        row['Product Name'] ||
        row['product_name'] ||
        row['Title'] ||
        row['Watch Name'] ||
        row['Timepiece Name'] ||
        row.Name ||
        ''
      ).trim();

      if (!rawName) {
        skippedRows.push({
          row: rowIndex,
          name: `Row ${rowIndex}`,
          reason: 'Missing required Product Name / Title column or empty value',
        });
        continue;
      }

      // 2. Core Pricing: Price (REQUIRED > 0, unless status is Sold)
      const rawStatus = (row.status || row.Status || 'active').trim().toLowerCase();
      const rawPriceField = row.price !== undefined ? row.price : (row.Price !== undefined ? row.Price : '');
      const isSold =
        rawStatus === 'sold' ||
        String(rawPriceField).trim().toLowerCase() === 'sold';

      let parsedPrice = parsePrice(rawPriceField);
      if (isSold && (parsedPrice === null || parsedPrice < 0)) {
        parsedPrice = 0; // Sold items can have 0 price
      }

      if (parsedPrice === null || (!isSold && parsedPrice <= 0)) {
        skippedRows.push({
          row: rowIndex,
          name: rawName,
          reason: `Invalid or missing price "${rawPriceField}" (price must be a positive number > 0 unless status is Sold)`,
        });
        continue;
      }

      const parsedOriginalPrice = parsePrice(row.originalPrice || row['Original Price'] || row.compareAtPrice);

      // 3. Match Existing Record in Memory (Upsert) by SKU or Canonical Slug
      const rowSku = (row.sku || row.SKU || row.Sku || '').trim();
      const customSlugInput = (row.canonicalSlug || row.slug || row.Slug || '').trim();
      let baseSlug = customSlugInput
        ? generateSlug(customSlugInput)
        : generateSlug(rawName);
      if (!baseSlug) baseSlug = `timepiece-${Date.now()}`;

      let existingTimepiece: any = null;
      if (rowSku) {
        existingTimepiece = existingBySku.get(rowSku) || null;
      }
      if (!existingTimepiece && baseSlug) {
        existingTimepiece = existingBySlug.get(baseSlug) || null;
      }

      let finalSlug = baseSlug;
      if (existingTimepiece) {
        // PRESERVE exact existing slug so live URLs never break
        finalSlug = existingTimepiece.slug;
      } else {
        let counter = 1;
        while (usedSlugs.has(finalSlug) || existingSlugsSet.has(finalSlug)) {
          finalSlug = `${baseSlug}-${counter}`;
          counter++;
        }
      }
      usedSlugs.add(finalSlug);
      existingSlugsSet.add(finalSlug);

      // 4. Forgiving Image Resolution (Dedicated image1-image6, mainImage, galleryImages, or pipe-delimited)
      const imageCandidates: string[] = [];

      const colImage1 = (
        row.image1 ||
        row['Image 1'] ||
        row['image 1'] ||
        row.mainImage ||
        row['Main Image'] ||
        row['main_image'] ||
        row.image ||
        row.Image ||
        ''
      ).trim();

      const colImage2 = (row.image2 || row['Image 2'] || row['image 2'] || '').trim();
      const colImage3 = (row.image3 || row['Image 3'] || row['image 3'] || '').trim();
      const colImage4 = (row.image4 || row['Image 4'] || row['image 4'] || '').trim();
      const colImage5 = (row.image5 || row['Image 5'] || row['image 5'] || '').trim();
      const colImage6 = (row.image6 || row['Image 6'] || row['image 6'] || '').trim();

      [colImage1, colImage2, colImage3, colImage4, colImage5, colImage6].forEach((t) => {
        if (t && !imageCandidates.includes(t)) imageCandidates.push(t);
      });

      const delimitedImages = (
        row.galleryImages ||
        row['Gallery Images'] ||
        row.images ||
        row['Images'] ||
        row['images'] ||
        ''
      )
        .split(/[|,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const img of delimitedImages) {
        if (!imageCandidates.includes(img)) {
          imageCandidates.push(img);
        }
      }

      const matchedImages: string[] = [];
      const missingForThisRow: string[] = [];

      for (const token of imageCandidates) {
        if (matchedImages.length >= 6) break;

        if (token.startsWith('data:image/')) {
          matchedImages.push(await persistProductImageIfDataUri(token));
          continue;
        }

        // Is it already a full URL or absolute path?
        if (
          token.startsWith('/') ||
          token.startsWith('http://') ||
          token.startsWith('https://')
        ) {
          matchedImages.push(normalizeProductImageUrl(token));
          continue;
        }

        // Filename lookup in ZIP
        const baseFilename = path.basename(token).toLowerCase();
        if (zipImageMap.has(baseFilename)) {
          matchedImages.push(zipImageMap.get(baseFilename)!);
        } else {
          missingForThisRow.push(token);
          unmatchedImagesSet.add(token);
        }
      }

      if (missingForThisRow.length > 0) {
        warnings.push(
          `Row ${rowIndex} (${rawName}): image(s) [${missingForThisRow.join(', ')}] not found in ZIP archive — saved with ${matchedImages.length} available image(s)`
        );
      } else if (imageCandidates.length === 0) {
        warnings.push(
          `Row ${rowIndex} (${rawName}): no image filenames specified — saved with default placeholder image`
        );
      }

      // Keep up to 6 unique/resolved image slots (or preserve existing images if none specified)
      const fallbackPlaceholder = '/logo.png';
      let normalizedImages: string[] = [];

      if (matchedImages.length > 0) {
        normalizedImages = [...matchedImages].slice(0, 6);
      } else if (
        existingTimepiece &&
        Array.isArray(existingTimepiece.images) &&
        existingTimepiece.images.length > 0 &&
        !existingTimepiece.images.every((img: string) => img === fallbackPlaceholder)
      ) {
        // PRESERVE existing images in MongoDB if no new images were extracted in this re-upload!
        normalizedImages = [...existingTimepiece.images].slice(0, 6);
      } else {
        normalizedImages = [fallbackPlaceholder];
      }

      // 5. Match category triad with auto-registration of missing categories
      let assignedCategory: any = defaultParentCategory?._id;
      let assignedSubCategory: any = null;
      let assignedWatchCategory: any = null;

      const rawCatOriginal = (row.category || row.Category || '').trim();
      const rawCat = rawCatOriginal.toLowerCase();
      if (rawCat) {
        let matched = allCategories.find(
          (c: any) =>
            (c.name && c.name.toLowerCase() === rawCat) ||
            (c.slug && c.slug.toLowerCase() === rawCat)
        );
        if (matched) {
          if (matched.parentId) {
            assignedCategory = matched.parentId;
            assignedSubCategory = matched._id;
          } else {
            assignedCategory = matched._id;
          }
        } else {
          // Auto-register top-level category if missing (e.g. "Sold Watches", "Pre-Owned")
          try {
            const formattedCatName = rawCatOriginal
              .split(/[\s_-]+/)
              .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
              .join(' ');
            const newCatSlug = generateSlug(rawCatOriginal);
            const createdCat = await Category.create({
              name: formattedCatName,
              slug: newCatSlug || `cat-${Date.now()}`,
              parentId: null,
              rank: allCategories.filter((c: any) => !c.parentId).length + 1,
              status: 'active',
              isTopCategory: false,
            });
            allCategories.push(createdCat.toObject());
            assignedCategory = createdCat._id;
          } catch (err) {
            console.warn('Failed to auto-create category in bulk import:', err);
          }
        }
      }

      // Match explicit subCategory if provided (e.g. "Men's Collection", "Women's Collection")
      const rawSubCatOriginal = (row.subCategory || row.SubCategory || row.subcategory || '').trim();
      const rawSubCat = rawSubCatOriginal.toLowerCase();
      if (rawSubCat) {
        let matchedSub = allCategories.find(
          (c: any) =>
            c.parentId &&
            String(c.parentId) === String(assignedCategory) &&
            ((c.name && c.name.toLowerCase() === rawSubCat) ||
              (c.slug && c.slug.toLowerCase() === rawSubCat))
        );
        if (!matchedSub) {
          matchedSub = allCategories.find(
            (c: any) =>
              c.parentId &&
              ((c.name && c.name.toLowerCase() === rawSubCat) ||
                (c.slug && c.slug.toLowerCase() === rawSubCat))
          );
        }
        if (matchedSub) {
          assignedSubCategory = matchedSub._id;
        } else if (assignedCategory) {
          // Auto-register subcategory under assignedCategory if missing
          try {
            const parentCatObj = allCategories.find((c: any) => String(c._id) === String(assignedCategory));
            const parentSlug = parentCatObj?.slug || 'cat';
            const formattedSubName = rawSubCatOriginal.toLowerCase().includes("men")
              ? (rawSubCatOriginal.toLowerCase().includes("women") || rawSubCatOriginal.toLowerCase().includes("ladies")
                  ? "Women's Collection"
                  : "Men's Collection")
              : rawSubCatOriginal;
            const subSlug = `${parentSlug}-${generateSlug(formattedSubName)}`;
            const createdSub = await Category.create({
              name: formattedSubName,
              slug: subSlug,
              parentId: assignedCategory,
              rank: allCategories.filter((c: any) => String(c.parentId) === String(assignedCategory)).length + 1,
              status: 'active',
              isTopCategory: false,
            });
            allCategories.push(createdSub.toObject());
            assignedSubCategory = createdSub._id;
          } catch (err) {
            console.warn('Failed to auto-create subcategory in bulk import:', err);
          }
        }
      }

      // Match watchCategory (Normalized Brand / Maison, e.g. Audemars Piguet, Rolex, Bvlgari)
      const rawWatchCatOriginal = (
        row.watchCategory ||
        row.WatchCategory ||
        row.brand ||
        row.Brand ||
        ''
      ).trim();
      const rawWatchCat = rawWatchCatOriginal.toLowerCase();

      if (rawWatchCat) {
        const matchedWatchCat = allWatchCategories.find(
          (w: any) =>
            (w.name && w.name.toLowerCase() === rawWatchCat) ||
            (w.slug && w.slug.toLowerCase() === rawWatchCat)
        );
        if (matchedWatchCat) {
          assignedWatchCategory = matchedWatchCat._id;
        } else {
          try {
            const watchCatName = rawWatchCatOriginal;
            if (watchCatName) {
              const newSlug = generateSlug(watchCatName);
              const createdWatchCat = await WatchCategory.create({
                name: watchCatName,
                slug: newSlug || `watch-cat-${Date.now()}`,
                rank: allWatchCategories.length + 1,
                status: 'active',
              });
              allWatchCategories.push(createdWatchCat.toObject());
              assignedWatchCategory = createdWatchCat._id;
            }
          } catch {
            // Silently fallback without failing row
          }
        }
      }

      // 6. Minor Specs (Dedicated tag1, tag2, tag3 or pipe/comma delimited)
      const dedicatedTags: string[] = [
        row.tag1 || row['Tag 1'] || row['tag 1'] || '',
        row.tag2 || row['Tag 2'] || row['tag 2'] || '',
        row.tag3 || row['Tag 3'] || row['tag 3'] || '',
      ]
        .map((t) => String(t || '').trim())
        .filter(Boolean);

      const fallbackTags = (row.minorSpecs || row.tags || row.Tags || '')
        .split(/[|,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const minorSpecs = dedicatedTags.length > 0
        ? dedicatedTags.slice(0, 3)
        : fallbackTags.slice(0, 3);

      // 7. Key Specs (Dynamic specifications)
      const keySpecs: IKeySpec[] = [];
      const specTokens = (row.keySpecs || row['Key Specs'] || row['key_specs'] || '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

      for (const specToken of specTokens) {
        const colonIdx = specToken.indexOf(':');
        if (colonIdx > 0) {
          const label = specToken.slice(0, colonIdx).trim();
          const value = specToken.slice(colonIdx + 1).trim();
          if (label && value) {
            keySpecs.push({ label, value });
          }
        }
      }

      // Map individual common technical spec columns if present in CSV
      const commonSpecColumns: Array<{ col: string; label: string }> = [
        { col: 'caseSize', label: 'Case Size' },
        { col: 'Case Size', label: 'Case Size' },
        { col: 'caseMaterial', label: 'Case Material' },
        { col: 'Case Material', label: 'Case Material' },
        { col: 'dialColor', label: 'Dial Color' },
        { col: 'Dial Color', label: 'Dial Color' },
        { col: 'movement', label: 'Movement' },
        { col: 'Movement', label: 'Movement' },
        { col: 'caliber', label: 'Caliber' },
        { col: 'Caliber', label: 'Caliber' },
        { col: 'powerReserve', label: 'Power Reserve' },
        { col: 'Power Reserve', label: 'Power Reserve' },
        { col: 'waterResistance', label: 'Water Resistance' },
        { col: 'Water Resistance', label: 'Water Resistance' },
        { col: 'strapMaterial', label: 'Strap Material' },
        { col: 'Strap Material', label: 'Strap Material' },
        { col: 'year', label: 'Production Year' },
        { col: 'Year', label: 'Production Year' },
      ];

      for (const { col, label } of commonSpecColumns) {
        const val = (row[col] || '').trim();
        if (val && !keySpecs.some((k) => k.label.toLowerCase() === label.toLowerCase())) {
          keySpecs.push({ label, value: val });
        }
      }

      // 8. Pillars
      const rowPillars: IPillar[] = [];
      if (row.pillar1Title || row.pillar1Desc) {
        rowPillars.push({
          title: (row.pillar1Title || '').trim(),
          description: (row.pillar1Desc || '').trim(),
        });
      }
      if (row.pillar2Title || row.pillar2Desc) {
        rowPillars.push({
          title: (row.pillar2Title || '').trim(),
          description: (row.pillar2Desc || '').trim(),
        });
      }
      if (row.pillar3Title || row.pillar3Desc) {
        rowPillars.push({
          title: (row.pillar3Title || '').trim(),
          description: (row.pillar3Desc || '').trim(),
        });
      }

      const finalPillars = rowPillars.length > 0 ? rowPillars : DEFAULT_PILLARS;

      // 9. Status
      const finalStatus = ['active', 'draft', 'sold'].includes(rawStatus)
        ? (rawStatus as 'active' | 'draft' | 'sold')
        : (isSold ? 'sold' : 'active');

      // 10. SEO Metadata
      const rawCanonicalUrl = (row.canonicalUrl || row['Canonical URL'] || row['canonical_url'] || '').trim();
      const canonicalUrl = rawCanonicalUrl
        ? (rawCanonicalUrl.startsWith('/') || /^https?:\/\//i.test(rawCanonicalUrl) ? rawCanonicalUrl : `/${rawCanonicalUrl}`)
        : `/timepiece/${finalSlug}`;

      const rawKeywords = row.focusKeywords || row.keywords || row.Keywords || '';
      const seo = {
        metaTitle: (row.metaTitle || row['Meta Title'] || '').trim() || `${rawName} | Horologe Royale`,
        metaDescription: (
          (row.metaDescription || row['Meta Description'] || '').trim() ||
          row.tagline ||
          row.subtitle ||
          `Discover the ${rawName} at Horologe Royale. Certified luxury timepieces with verified provenance.`
        ).trim(),
        canonicalUrl,
        keywords: rawKeywords
          .split(',')
          .map((k: string) => k.trim())
          .filter(Boolean),
      };

      // 11. Featured Showcase Flag (strictly default to false)
      const rawFeaturedShowcase = (
        row.isFeaturedShowcase ||
        row.featuredShowcase ||
        row.is_featured_showcase ||
        row['Featured Showcase'] ||
        row['Is Featured Showcase'] ||
        row['Featured on Homepage'] ||
        ''
      ).toString().trim().toLowerCase();
      const isFeaturedShowcase = ['true', '1', 'yes', 'y'].includes(rawFeaturedShowcase);

      // 12. Queue Database Operation (Skip unchanged existing rows; batch via bulkWrite)
      const timepiecePayload = {
        name: rawName,
        slug: finalSlug,
        brand: (row.brand || row.Brand || '').trim() || (rawName.split(' ')[0] || ''),
        model: (row.model || row.Model || '').trim(),
        reference: (row.reference || row.Reference || row.ref || row.Ref || '').trim(),
        sku: rowSku,
        images: normalizedImages,
        minorSpecs,
        category: assignedCategory,
        subCategory: assignedSubCategory,
        watchCategory: assignedWatchCategory,
        conditionBadge: (row.conditionBadge || row.condition || row.Condition || row['Condition Badge'] || 'Preowned').trim(),
        gradeBadge: (row.gradeBadge || row.grade || row.Grade || row['Grade Badge'] || 'Excellent Condition').trim(),
        scopeBadge: (row.scopeBadge || row.scope || row.Scope || row.boxAndPapers || row['Box and Papers'] || row['Scope Badge'] || 'Full Set').trim(),
        tagline: (row.tagline || row.subtitle || row.Subtitle || row.Tagline || '').trim(),
        price: parsedPrice,
        originalPrice: parsedOriginalPrice && parsedOriginalPrice > 0 ? parsedOriginalPrice : undefined,
        heritageHeadline: (row.heritageHeadline || row['Heritage Headline'] || row.highlights || row.Highlights || '').trim(),
        heritageStory: (row.heritageStory || row['Heritage Story'] || row.description || row.Description || '').trim(),
        pillars: finalPillars,
        keySpecs,
        seo,
        isFeaturedShowcase,
        status: finalStatus,
      };

      if (existingTimepiece) {
        if (isTimepieceUnchanged(existingTimepiece, timepiecePayload)) {
          unchangedCount++;
        } else {
          bulkOperations.push({
            updateOne: {
              filter: { _id: existingTimepiece._id },
              update: { $set: timepiecePayload },
            },
          });
          queuedRowMeta.push({ row: rowIndex, name: rawName, action: 'update' });
          updatedCount++;
        }
      } else {
        const now = new Date();
        bulkOperations.push({
          insertOne: {
            document: {
              ...timepiecePayload,
              enableBespokeSourcing: false,
              createdAt: now,
              updatedAt: now,
            },
          },
        });
        queuedRowMeta.push({ row: rowIndex, name: rawName, action: 'create' });
        existingBySlug.set(finalSlug, { ...timepiecePayload, slug: finalSlug });
        if (rowSku && !existingBySku.has(rowSku)) {
          existingBySku.set(rowSku, { ...timepiecePayload, slug: finalSlug });
        }
        createdCount++;
      }
    }

    if (bulkOperations.length > 0) {
      try {
        await Timepiece.bulkWrite(bulkOperations, { ordered: false });
      } catch (bulkErr: any) {
        const writeErrors = bulkErr?.writeErrors || [];
        if (writeErrors.length > 0) {
          for (const we of writeErrors) {
            const errIdx = typeof we?.index === 'number' ? we.index : -1;
            const meta = errIdx >= 0 ? queuedRowMeta[errIdx] : undefined;
            if (meta?.action === 'create') createdCount = Math.max(0, createdCount - 1);
            if (meta?.action === 'update') updatedCount = Math.max(0, updatedCount - 1);
            skippedRows.push({
              row: meta?.row || 0,
              name: meta?.name || 'Batch item',
              reason: we?.errmsg || we?.message || 'Database bulkWrite error',
            });
          }
        } else {
          throw bulkErr;
        }
      }
    }

    return NextResponse.json({
      success: true,
      importedCount: createdCount + updatedCount,
      createdCount,
      updatedCount,
      unchangedCount,
      imagesExtractedCount,
      warnings,
      skippedRows,
      errors: skippedRows, // backwards compatibility
      unmatchedImages: Array.from(unmatchedImagesSet),
    });
  } catch (error: any) {
    console.error('[API_BULK_IMPORT_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Bulk import failed' },
      { status: 500 }
    );
  }
}
