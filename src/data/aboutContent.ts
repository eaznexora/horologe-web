export interface KeyFigure {
  value: string;
  label: string;
  sublabel?: string;
}

export interface MaisonChapter {
  index: string;
  year: string;
  title: string;
  tagline?: string;
  description: string;
}

export interface MaisonPillar {
  index: string;
  title: string;
  metric: string;
  description: string;
  checkpoints?: string[];
}

export const ABOUT_HERO_CONTENT = {
  headline: "GUARDIANS OF MECHANICAL PERFECTION.",
  subheadline:
    "Founded in Mumbai with a singular devotion to Swiss haute horlogerie, Horologe Royale curates, authenticates, and preserves the world’s most storied timepieces.",
  primaryCtaText: "EXPLORE THE COLLECTION",
  primaryCtaHref: "/collections",
  secondaryCtaText: "BOOK PRIVATE CONSULTATION",
  secondaryCtaHref: "/concierge",
  defaultMediaUrl: "/assets/horologe%20store%201.png",
};

export const MAISON_KEY_FIGURES: KeyFigure[] = [
  {
    value: "28+",
    label: "Years of Horological Heritage",
    sublabel: "Est. 1998 in South Mumbai",
  },
  {
    value: "72-POINT",
    label: "Master Watchmaker Inspection",
    sublabel: "Swiss Chronometric Benchmarks",
  },
  {
    value: "100%",
    label: "Authenticated Provenance",
    sublabel: "Archival Lifetime Guarantee",
  },
  {
    value: "₹500 Cr+",
    label: "Timepieces Curated & Placed",
    sublabel: "Across Private Portfolios",
  },
];

export const MAISON_ORIGIN_STORY = {
  sectionEyebrow: "OUR ORIGIN STORY",
  title: "BORN FROM A COLLECTOR’S OBSESSION",
  image: "/assets/horologe%20store%201.png",
  imageCaption: "KALA GHODA ATELIER  •  MUMBAI",
  paragraphs: [
    "Born from a collector's obsession in 1998, Horologe Royale was founded in the historic heart of South Mumbai with a singular ambition: to create an uncompromised sanctuary for genuine Swiss haute horlogerie in India. What began as a discreet, private vault advising discerning connoisseurs on rare vintage references has grown into a revered national institution.",
    "Every timepiece that passes through our doors is treated not as a commercial commodity, but as a living piece of mechanical history. From historic manual-wind chronographs to modern Grand Complications, our curators scour private collections, estates, and trusted international partners to secure pieces of impeccable provenance and unpolished integrity.",
    "Our master watchmakers subject every case, caliber, and escapement to exhaustive scrutiny. We operate with absolute discretion, ensuring that every collector—whether acquiring their first grail watch or commissioning a bespoke vintage reference—receives the undivided expertise and lifetime commitment of our atelier.",
  ],
  pullQuote:
    "“A fine mechanical timepiece is never merely owned; it is held in trust for the next generation.”",
};

export const MAISON_ATELIER_FILM_CONTENT = {
  caption:
    "THE ART OF CALIBRATION  —  EVERY MOVEMENT TESTED TO CHRONOMETRIC STANDARDS",
  defaultMediaUrl: "/assets/CTA-desktop.png",
};

export const MAISON_CHAPTERS: MaisonChapter[] = [
  {
    index: "01",
    year: "1998",
    title: "The Private Vault",
    tagline: "HERITAGE ESTATE ADVISORY",
    description:
      "Began advising private collectors across South Mumbai on vintage Swiss chronographs, perpetual calendars, and historically significant complication pieces.",
  },
  {
    index: "02",
    year: "2009",
    title: "The Authentication Atelier",
    tagline: "DIAGNOSTIC BENCH EXPANSION",
    description:
      "Established an in-house Swiss-equipped horological diagnostic bench featuring timing machines, dry/wet pressure chambers, and microscopic movement inspection.",
  },
  {
    index: "03",
    year: "2016",
    title: "The Kala Ghoda Boutique",
    tagline: "APPOINTMENT-ONLY SANCTUARY",
    description:
      "Opened our appointment-only collectors' boutique in Mumbai’s historic art district, curating an unprecedented collection of museum-grade timepieces.",
  },
  {
    index: "04",
    year: "2026",
    title: "Digital Private Concierge",
    tagline: "GLOBAL VAULT LOGISTICS",
    description:
      "Extended white-glove global sourcing, insured armored transport, and discreet portfolio advisory to collectors across the globe.",
  },
];

export const MAISON_PILLARS: MaisonPillar[] = [
  {
    index: "01",
    title: "Sourcing & Provenance",
    metric: "UNPOLISHED INTEGRITY",
    description:
      "Privileged acquisitions from private vaults, heritage estates, and European collectors, securing timepieces in authentic, collector-grade condition.",
    checkpoints: [
      "Direct estate provenance tracking",
      "Original box, papers, and ledger validation",
      "Strict zero-aftermarket components guarantee",
    ],
  },
  {
    index: "02",
    title: "Master Watchmaker Inspection",
    metric: "72-POINT PROTOCOL",
    description:
      "Every caliber undergoes acoustic chronometric timing, amplitude diagnostics, water-resistance pressure tests, and case magnetism evaluation.",
    checkpoints: [
      "Multi-position Swiss Witschi rate analysis",
      "Dry and wet pressure chamber testing",
      "Escapement lubrication and movement inspection",
    ],
  },
  {
    index: "03",
    title: "Archival Certification",
    metric: "100% LIFETIME GUARANTEE",
    description:
      "Exhaustive forensic matching against manufacture archives, movement serials, and historical production registers with permanent authenticity warranty.",
    checkpoints: [
      "Maison archive serial register verification",
      "Dial, hands, and bezel period-correct cross-check",
      "Cryptographic tamper-evident Horologe Royale certificate",
    ],
  },
  {
    index: "04",
    title: "Private Boutique Concierge",
    metric: "WHITE-GLOVE DISCRETION",
    description:
      "Confidential one-on-one counsel at our Kala Ghoda boutique or private residences, backed by fully insured global armored transit.",
    checkpoints: [
      "Appointment-only Kala Ghoda private viewing",
      "Bespoke international rarity sourcing",
      "Fully insured armored door-to-door logistics",
    ],
  },
];

export const MAISON_SALON_CTA = {
  eyebrow: "PRIVATE VIEWINGS & INQUIRIES",
  headline: "EXPERIENCE HOROLOGE ROYALE IN PERSON",
  subtitle:
    "Visit our private boutique in Kala Ghoda, Mumbai, or request a bespoke timepiece sourcing consultation with our senior horologists.",
  primaryButtonText: "EXPLORE COLLECTION",
  primaryButtonHref: "/collections",
  secondaryButtonText: "SPEAK WITH CONCIERGE",
  secondaryButtonHref: "/concierge",
  defaultMediaUrl: "/assets/own-time-desktop.png",
};
