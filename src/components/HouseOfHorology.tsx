import BannerLink from "@/components/BannerLink";
import LazyVideo from "@/components/LazyVideo";
import { isVideoMedia } from "@/lib/bannerMedia";
import { DEFAULT_BRAND_LOGOS, type BrandLogoItem } from "@/lib/brandLogos";
import { normalizeMediaUrl } from "@/lib/imageUrl";

interface HouseOfHorologyProps {
  banners?: Record<string, { desktopUrl?: string; mobileUrl?: string; linkUrl?: string; mediaType?: string }>;
  brandLogos?: BrandLogoItem[];
}

export default function HouseOfHorology({
  banners = {},
  brandLogos = [],
}: HouseOfHorologyProps) {
  const activeLogos = (brandLogos && brandLogos.length > 0 ? brandLogos : DEFAULT_BRAND_LOGOS)
    .filter((logo) => logo && logo.isActive !== false && Boolean(logo.imageUrl))
    .map((logo) => ({
      ...logo,
      imageUrl: normalizeMediaUrl(logo.imageUrl),
    }));

  const resolvedLogos = activeLogos.length > 0 ? activeLogos : DEFAULT_BRAND_LOGOS;
  // Repeat active logos inside each half-track so even 1–5 logos span wide desktop screens with zero gaps
  const repeatCount = Math.max(1, Math.ceil(10 / resolvedLogos.length));
  const halfTrackLogos = Array.from({ length: repeatCount }, () => resolvedLogos).flat();
  const marqueeLogos = [...halfTrackLogos, ...halfTrackLogos];
  const marqueeDurationSec = Math.max(22, Math.round(halfTrackLogos.length * 3.2));
  const hohSlot = banners?.["house-of-horology"];
  const hohSrc = hohSlot?.desktopUrl || "/assets/horologe%20store%201.png";
  const hohMedia = isVideoMedia(hohSrc, hohSlot?.mediaType) ? (
    <LazyVideo
      src={hohSrc}
      autoPlay
      muted
      loop
      playsInline
      priority
      viewport="all"
      wrapperClassName="relative w-full h-full overflow-hidden flex justify-end"
      className="w-full h-auto md:w-auto md:h-full object-contain object-right md:object-right-top"
      style={{ maxHeight: '95%' }}
    />
  ) : (
    <img
      src={hohSrc}
      alt="Horologe Royale Storefront"
      loading="lazy"
      decoding="async"
      className="w-full h-auto md:w-auto md:h-full object-contain object-right md:object-right-top"
      style={{ maxHeight: '95%' }}
    />
  );

  return (
    <section className="w-full bg-[#E7DDD2] flex flex-col relative z-20">
      <div className="flex flex-col md:flex-row w-full justify-between items-stretch">
        {/* Mobile Layout Wrapper (< md) */}
        <div className="flex flex-col w-full md:hidden bg-[#E7DDD2]">
          {/* Upper Text Block */}
          <div className="px-5 pt-2 pb-5">
            <h2
              className="font-serif tracking-tight uppercase"
              style={{ fontSize: 'clamp(2.75rem, 11vw, 3.5rem)', lineHeight: 1.05 }}
            >
              <span className="block text-[#1C1A17]">THE HOUSE OF</span>
              <span className="block text-[#A38350]">HOROLOGY.</span>
            </h2>
            <p
              className="mt-3.5 text-[#2B2724] font-normal tracking-normal max-w-none"
              style={{ fontSize: 'clamp(1rem, 4.2vw, 1.15rem)', lineHeight: 1.5 }}
            >
              An ever-evolving collection of distinguished timepieces, sourced with discretion and selected for those who appreciate what lies beyond the dial.
            </p>
          </div>

          {/* Full-Bleed Divider Line */}
          <div style={{ width: '100%', height: '1.5px', backgroundColor: '#B8A996', margin: '28px 0' }} />

          {/* Stats Block */}
          <div className="flex flex-col items-center gap-5 px-4 pb-8">
            {/* Stat 1 */}
            <div className="flex items-center justify-start gap-5 w-[310px]">
              <span className="font-serif" style={{ fontSize: '106px', lineHeight: '0.85', color: '#A38350', fontWeight: 300, letterSpacing: '-0.03em', display: 'inline-block' }}>
                11+
              </span>
              <span className="font-sans" style={{ fontSize: '18.5px', fontWeight: 600, letterSpacing: '0.16em', lineHeight: '1.2', color: '#1C1A17', textTransform: 'uppercase', display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: 'translateY(9px)' }}>
                <span>YEARS OF</span>
                <span>EXPERTISE</span>
              </span>
            </div>

            {/* Stat 2 */}
            <div className="flex items-center justify-start gap-5 w-[310px]">
              <span className="font-serif" style={{ fontSize: '106px', lineHeight: '0.85', color: '#A38350', fontWeight: 300, letterSpacing: '-0.03em', display: 'inline-block' }}>
                3500+
              </span>
              <span className="font-sans" style={{ fontSize: '18.5px', fontWeight: 600, letterSpacing: '0.16em', lineHeight: '1.2', color: '#1C1A17', textTransform: 'uppercase', display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: 'translateY(9px)' }}>
                <span>PIECES</span>
                <span>SOURCED</span>
              </span>
            </div>
          </div>
        </div>

        {/* Desktop Layout Wrapper (>= md) */}
        <div className="w-full md:flex-1 hidden md:flex flex-col justify-between md:px-16 lg:px-24 xl:px-32 md:pt-0 md:pb-10 lg:pb-14">
          <div className="md:pt-14 lg:pt-[4.75rem]">
            <h2 className="font-serif md:text-[2.85rem] lg:text-[4.25rem] xl:text-[5.7rem] font-normal tracking-tight leading-tight md:leading-[0.95] uppercase">
              <span className="block text-[#1C1A17]">THE HOUSE OF</span>
              <span className="block text-[#A38350]">HOROLOGY.</span>
            </h2>

            <p className="font-sans md:text-base lg:text-[18px] font-normal md:leading-[1.6] md:text-[#4A4641] md:max-w-[95%] lg:max-w-xl md:mt-[1.3rem]">
              An ever-evolving collection of distinguished timepieces, sourced with discretion and selected for those who appreciate what lies beyond the dial.
            </p>
          </div>

          <div className="border-t border-[#B5AEA1] w-full mb-8"></div>

          <div className="flex md:flex-row md:items-center md:gap-12 lg:gap-20 md:ml-8 lg:ml-12 md:-mt-4 lg:-mt-6 md:-translate-y-[10px]">
            {/* Stat 1 */}
            <div className="flex items-center md:gap-3 lg:gap-4">
              <span className="font-serif md:text-8xl lg:text-[100px] xl:text-[112px] font-light text-[#A38350] tracking-tight leading-none select-none inline-block md:-translate-y-[12px]">
                11+
              </span>
              <span className="font-sans md:text-base lg:text-lg font-semibold md:tracking-[0.2em] md:leading-[1.3] md:text-[#2B2724] uppercase flex flex-col justify-center">
                <span>YEARS OF</span>
                <span>EXPERTISE</span>
              </span>
            </div>
            {/* Stat 2 */}
            <div className="flex items-center md:gap-3 lg:gap-4">
              <span className="font-serif md:text-8xl lg:text-[100px] xl:text-[112px] font-light text-[#A38350] tracking-tight leading-none select-none inline-block md:-translate-y-[12px]">
                3500+
              </span>
              <span className="font-sans md:text-base lg:text-lg font-semibold md:tracking-[0.2em] md:leading-[1.3] md:text-[#2B2724] uppercase flex flex-col justify-center">
                <span>PIECES</span>
                <span>SOURCED</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Column (Store Image) */}
        <div className="w-full md:w-auto relative flex justify-end bg-[#E7DDD2]">
          <BannerLink
            href={hohSlot?.linkUrl}
            className={hohSlot?.linkUrl?.trim() ? "cursor-pointer block w-full md:w-auto" : undefined}
          >
            {hohMedia}
          </BannerLink>
        </div>
      </div>

      {/* Brand Logos Shelf — Smooth Infinite Marquee on Desktop & Mobile */}
      <div className="hr-brand-marquee-container w-full bg-[#E7DDD2] border-t border-b border-[#B5AEA1] overflow-hidden py-5 md:py-4 lg:py-5 relative z-30 md:-mt-6 lg:-mt-10">
        <div
          className="hr-brand-marquee-track"
          style={{ ["--marquee-duration" as string]: `${marqueeDurationSec}s` }}
        >
          {marqueeLogos.map((logo, idx) => (
            <div
              key={`${logo._id || logo.name}-${idx}`}
              className="relative flex-shrink-0 flex items-center justify-center h-[52px] md:h-11 lg:h-12 xl:h-14 w-[176px] sm:w-[192px] md:w-44 lg:w-48 xl:w-56 mx-2 md:mx-6 lg:mx-8"
            >
              <img
                src={logo.imageUrl}
                alt={logo.name || "Luxury Watchmaker"}
                loading="eager"
                decoding="async"
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
