/**
 * Determines whether a SiteBanner slot should render as an autoplaying video
 * instead of a static image. Checks explicit video file extensions first,
 * explicit image file extensions second, and falls back to `mediaType`.
 */
export function isVideoMedia(url?: string, mediaType?: string): boolean {
  if (!url) return false;
  const cleanUrl = url.toLowerCase().split("?")[0].split("#")[0];
  if (/\.(mp4|webm|ogg|mov|m4v)$/.test(cleanUrl)) {
    return true;
  }
  if (/\.(png|jpe?g|webp|gif|svg|avif)$/.test(cleanUrl)) {
    return false;
  }
  return mediaType === "video";
}
