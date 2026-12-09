/**
 * Uploads an admin-selected product image file directly to `/api/admin/upload-media`
 * under the `products` folder so raw base64 data URIs are never stored in MongoDB.
 */
export async function uploadProductImageFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', 'products');

  const res = await fetch('/api/admin/upload-media', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success || !data?.url) {
    throw new Error(data?.error || 'Failed to upload product image');
  }

  return data.url as string;
}
