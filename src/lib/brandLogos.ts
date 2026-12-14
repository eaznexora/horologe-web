import { normalizeMediaUrl } from '@/lib/imageUrl';

export interface BrandLogoItem {
  _id?: string;
  name: string;
  imageUrl: string;
  order: number;
  isActive: boolean;
}

export const DEFAULT_BRAND_LOGOS: BrandLogoItem[] = [
  {
    name: 'Rolex',
    imageUrl: '/assets/Rolex%20slider.png',
    order: 0,
    isActive: true,
  },
  {
    name: 'Hublot',
    imageUrl: '/assets/Hublot%20slider.png',
    order: 1,
    isActive: true,
  },
  {
    name: 'Omega',
    imageUrl: '/assets/Omega%20slider.png',
    order: 2,
    isActive: true,
  },
  {
    name: 'Patek Philippe',
    imageUrl: '/assets/patek%20philip%20slider.png',
    order: 3,
    isActive: true,
  },
  {
    name: 'Audemars Piguet',
    imageUrl: '/assets/Audemars%20piguet%20slider.png',
    order: 4,
    isActive: true,
  },
];

export function normalizeBrandLogosList(raw: unknown): BrandLogoItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [];
  }

  return raw
    .map((item: any, index: number) => ({
      ...(item?._id ? { _id: String(item._id) } : {}),
      name: String(item?.name || `Brand ${index + 1}`).trim(),
      imageUrl: normalizeMediaUrl(item?.imageUrl),
      order: typeof item?.order === 'number' && Number.isFinite(item.order) ? item.order : index,
      isActive: item?.isActive !== false,
    }))
    .filter((item) => Boolean(item.imageUrl))
    .sort((a, b) => a.order - b.order);
}
