"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, User, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import CollectionsMegaMenu from "./CollectionsMegaMenu";
import MobileNavDrawer from "./MobileNavDrawer";
import SearchModal from "./SearchModal";
import BespokeSourcingModal from "./timepiece/BespokeSourcingModal";
import HypeTransitionOverlay, { useHypeTransition } from "./HypeTransitionOverlay";

interface HeaderProps {
  solidBg?: boolean;
}

export default function Header({ solidBg }: HeaderProps = {}) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchPinned, setIsSearchPinned] = useState(false);
  const [isBespokeModalOpen, setIsBespokeModalOpen] = useState(false);
  const [sourcingPrefillQuery, setSourcingPrefillQuery] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const isSearchPinnedRef = useRef(false);
  isSearchPinnedRef.current = isSearchPinned;

  const clearHoverTimers = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const closeSearch = useCallback(() => {
    clearHoverTimers();
    setIsSearchPinned(false);
    setIsSearchOpen(false);
  }, [clearHoverTimers]);

  const openSearchPinned = useCallback(() => {
    clearHoverTimers();
    setIsMobileMenuOpen(false);
    setIsSearchPinned(true);
    setIsSearchOpen(true);
  }, [clearHoverTimers]);

  const handleDesktopSearchMouseEnter = useCallback(() => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (isSearchOpen) return;
    hoverOpenTimerRef.current = window.setTimeout(() => {
      setIsSearchOpen(true);
    }, 150);
  }, [isSearchOpen]);

  const handleDesktopSearchMouseLeave = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (isSearchPinnedRef.current) return;
    hoverCloseTimerRef.current = window.setTimeout(() => {
      if (!isSearchPinnedRef.current) {
        setIsSearchOpen(false);
      }
    }, 180);
  }, []);

  const { isTransitioning: isHypeActive, triggerHype: triggerHypeTransition } = useHypeTransition(() => {
    setIsMobileMenuOpen(false);
  });

  const lastScrollYRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
    setIsHidden(false);
    closeSearch();
  }, [pathname, closeSearch]);

  // Global Cmd+K / Ctrl+K shortcut to open search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isSearchOpen) {
          closeSearch();
        } else {
          openSearchPinned();
        }
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      clearHoverTimers();
    };
  }, [isSearchOpen, openSearchPinned, closeSearch, clearHoverTimers]);

  // Scroll-Direction Auto-Hide & Reveal ("Headroom") Logic
  useEffect(() => {
    lastScrollYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
    setIsScrolled(lastScrollYRef.current > 20);

    const handleScroll = () => {
      if (rafIdRef.current !== null) return;

      rafIdRef.current = window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const lastScrollY = lastScrollYRef.current;
        const isTimepiecePage = pathnameRef.current?.startsWith("/timepiece");

        // Subtle backdrop & hairline threshold
        setIsScrolled(currentScrollY > 20);

        if (isTimepiecePage) {
          // On timepiece details: hide smoothly on slight downward scroll (> 24 && down)
          if (currentScrollY > 24 && currentScrollY > lastScrollY) {
            setIsHidden(true);
          }
          // Reveal the instant user scrolls up or returns near the top (<= 24)
          else if (currentScrollY < lastScrollY || currentScrollY <= 24) {
            setIsHidden(false);
          }
        } else {
          // Standard pages headroom logic
          if (currentScrollY <= 60) {
            setIsHidden(false);
          } else if (currentScrollY > lastScrollY + 8 && currentScrollY > 80) {
            setIsHidden(true);
          } else if (currentScrollY < lastScrollY - 5) {
            setIsHidden(false);
          }
        }

        lastScrollYRef.current = currentScrollY;
        rafIdRef.current = null;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok && isMounted) {
          const data = await res.json();
          setIsAuthenticated(Boolean(data.authenticated ?? (data.success && data.user)));
        } else if (isMounted) {
          setIsAuthenticated(false);
        }
      } catch {
        if (isMounted) {
          setIsAuthenticated(false);
        }
      }
    }
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const accountHref = isAuthenticated ? "/account" : "/login";
  const accountLabel = isAuthenticated ? "My Account" : "Sign In";

  // On home ("/"), header is transparent initially and becomes solid on scroll.
  // On all other inner pages, header is solid warm canvas bg right from initial load.
  const isHome = pathname === "/";
  const isSolid = solidBg !== undefined ? solidBg : (!isHome || isScrolled);

  const isTimepiecePage = pathname?.startsWith("/timepiece");

  // Overlay / Drawer Safety Lock:
  // If the mobile navigation drawer, mega-menu flyout, or search modal is open, force isHidden = false
  const shouldHide = isHidden && !isMobileMenuOpen && !isMegaMenuOpen && !isSearchOpen;

  return (
    <>
      <header
        className={`w-full flex items-center justify-between py-4 px-6 lg:px-12 fixed top-0 left-0 right-0 z-50 ${
          isTimepiecePage
            ? "transition-transform duration-300 ease-out"
            : "transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1.0)]"
        } will-change-transform ${
          shouldHide ? "-translate-y-full pointer-events-none" : "translate-y-0"
        } ${
          isSolid
            ? isScrolled
              ? "bg-[#E7DDD2]/95 backdrop-blur-md border-b border-[#5C4529]/15 shadow-xs"
              : "bg-[#E7DDD2] border-b border-[#5C4529]/15 shadow-xs"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <Link href="/" className="relative block ml-2 sm:ml-4 md:ml-8 lg:ml-12 xl:ml-16 w-64 h-16 md:w-80 md:h-20 lg:w-[360px] lg:h-24">
          <Image
            src="/assets/logo.png"
            alt="Horologe Royale Logo"
            fill
            sizes="(max-width: 768px) 260px, 360px"
            className="object-contain object-left"
            priority
          />
        </Link>

        <nav className="hidden md:flex items-center gap-8 lg:gap-10 text-xs lg:text-[13px] tracking-[0.16em] uppercase font-medium text-[#2C241E]">
          <CollectionsMegaMenu onOpenChange={setIsMegaMenuOpen} />
          <Link href="/about-us" className="hover:text-[#9D7E50] transition-colors cursor-pointer">
            ABOUT US
          </Link>
          <Link href="/insights" className="hover:text-[#9D7E50] transition-colors cursor-pointer">
            INSIGHTS
          </Link>
          <Link className="hover:text-[#9D7E50] transition-colors cursor-pointer whitespace-nowrap" href="/sell-your-luxury">
            SELL YOUR LUXURY
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-4">
          <button
            id="hr-desktop-search-trigger"
            type="button"
            onMouseEnter={handleDesktopSearchMouseEnter}
            onMouseLeave={handleDesktopSearchMouseLeave}
            onClick={() => {
              if (isSearchOpen && isSearchPinned) {
                closeSearch();
              } else {
                openSearchPinned();
              }
            }}
            aria-label="Search timepieces (Ctrl+K)"
            aria-expanded={isSearchOpen}
            title="Search timepieces (Cmd+K / Ctrl+K)"
            className={`w-10 h-10 rounded-full transition-colors duration-200 cursor-pointer select-none flex items-center justify-center ${
              isSearchOpen
                ? "bg-[#3E342B]/8 text-[#765733]"
                : "text-[#2C241E] hover:text-[#765733] hover:bg-[#3E342B]/5"
            }`}
          >
            <Search size={22} strokeWidth={1.75} />
          </button>

          <a
            href="/hype/"
            onClick={triggerHypeTransition}
            aria-label="Explore Hype"
            className="h-10 flex items-center justify-center cursor-pointer select-none"
          >
            <img 
              src="/assets/logo-button.png" 
              alt="Hype" 
              className="h-10 w-auto object-contain cursor-pointer hover:opacity-90 transition-opacity" 
            />
          </a>

          <Link href={accountHref}>
            <button 
              type="button"
              className="bg-[#6D5333] hover:bg-[#574227] text-[#FAF6F0] px-6 py-2.5 text-xs lg:text-[13px] font-medium tracking-[0.12em] transition-colors duration-300 shadow-sm cursor-pointer whitespace-nowrap rounded-none"
            >
              {accountLabel}
            </button>
          </Link>
        </div>

        {/* Mobile Header: Preserved appearance with Search, Account icon and tactile Menu button */}
        <div className="md:hidden flex items-center gap-3">
          <button
            type="button"
            onClick={openSearchPinned}
            aria-label="Search timepieces"
            aria-expanded={isSearchOpen}
            className="text-[#2C241E] hover:text-[#765733] p-1 active:scale-90 transition-all duration-150 cursor-pointer select-none"
          >
            <Search size={22} strokeWidth={1.8} />
          </button>
          <Link
            href={accountHref}
            aria-label={accountLabel}
            className="text-[#2C241E] p-1 active:scale-90 transition-transform duration-150 cursor-pointer select-none"
          >
            <User size={24} />
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="text-[#2C241E] active:scale-90 transition-transform duration-150 cursor-pointer select-none p-1"
            aria-label={isMobileMenuOpen ? "Close Menu" : "Open Menu"}
          >
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </header>

      {/* Full-Width Luxury Mobile Navigation Drawer */}
      <MobileNavDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onTriggerHype={triggerHypeTransition}
      />

      {/* Smart Luxury Search Dropdown (Desktop) & Top Slide-Down Drawer (Mobile) */}
      <SearchModal
        isOpen={isSearchOpen}
        isPinned={isSearchPinned}
        onPin={() => {
          clearHoverTimers();
          setIsSearchPinned(true);
        }}
        onClose={closeSearch}
        onRequestSourcing={(searchQuery) => {
          setSourcingPrefillQuery(searchQuery);
          setIsBespokeModalOpen(true);
        }}
        onDropdownMouseEnter={handleDesktopSearchMouseEnter}
        onDropdownMouseLeave={handleDesktopSearchMouseLeave}
      />

      {/* Global Private Bespoke Sourcing Dossier Modal */}
      <BespokeSourcingModal
        isOpen={isBespokeModalOpen}
        onClose={() => setIsBespokeModalOpen(false)}
        initialQuery={sourcingPrefillQuery}
      />

      {/* Luxury Full-Screen Hype Transition Curtain */}
      <HypeTransitionOverlay isActive={isHypeActive} />
    </>
  );
}

