export type Product = {
  id: string; slug: string; title: string; category: string; software: string;
  description: string; priceMGA: number; priceEUR: number; oldPriceEUR?: number;
  badge?: string; format: string; version: string; image: string; preview: string;
  downloads: number; rating: number; featured?: boolean; requiredPlanCode?: "pro" | "pro_plus" | "elite" | null;
};

export const categories = [
  "After Effects", "Premiere Pro", "DaVinci Resolve", "Final Cut Pro", "Sony Vegas",
  "Openers", "Intros", "Outros", "Titles", "Lower Thirds", "Slideshow",
  "Logo Reveal", "Broadcast Packages", "Transitions", "Motion Graphics",
  "Footage", "Music", "Sound Effects", "Voiceovers", "Graphics", "Photos",
  "Plugins", "Courses", "Bundles"
];

export const products: Product[] = [
  {
    id: "p01", slug: "cinematic-title-collection", title: "Cinematic Title Collection",
    category: "Titles", software: "After Effects",
    description: "A refined collection of animated cinematic titles designed for trailers, promos and premium video projects. Customize typography, colors and timing directly in your editing workflow.",
    priceMGA: 12000, priceEUR: 19, oldPriceEUR: 39, badge: "BESTSELLER",
    format: "AEP · MOGRT", version: "After Effects 2022+", image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=85",
    preview: "https://cdn.coverr.co/videos/coverr-aerial-view-of-a-city-at-night-1579/1080p.mp4",
    downloads: 1240, rating: 4.9, featured: true
  },
  {
    id: "p02", slug: "modern-transition-pack", title: "Modern Transition Pack",
    category: "Transitions", software: "Premiere Pro",
    description: "Smooth, professional transitions for fast-paced edits, social campaigns and commercial films. Drag, drop and adjust with a clean, intuitive workflow.",
    priceMGA: 9000, priceEUR: 15, badge: "NEW",
    format: "PRPROJ · MOGRT", version: "Premiere Pro 2021+", image: "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 860, rating: 4.8, featured: true
  },
  {
    id: "p03", slug: "film-look-luts", title: "Film Look LUTs",
    category: "Graphics", software: "DaVinci Resolve",
    description: "A carefully balanced set of cinematic color looks for portraits, travel films and branded content. Designed to give footage a consistent, polished finish.",
    priceMGA: 6000, priceEUR: 9, format: "CUBE · 3DL", version: "DaVinci Resolve 17+", image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 2140, rating: 4.9, featured: true
  },
  {
    id: "p04", slug: "urban-cinematic-footage", title: "Urban Cinematic Footage",
    category: "Footage", software: "Universal",
    description: "Atmospheric city footage for documentaries, presentations and creative campaigns. High-quality clips selected for flexible professional use.",
    priceMGA: 15000, priceEUR: 24, badge: "POPULAR",
    format: "MP4 · 4K", version: "4K UHD", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 590, rating: 4.7, featured: true
  },
  {
    id: "p05", slug: "minimal-logo-reveal", title: "Minimal Logo Reveal",
    category: "Logo Reveal", software: "After Effects",
    description: "Elegant logo animations with editable timing, color and background controls. A versatile opener for brands, creators and agencies.",
    priceMGA: 7500, priceEUR: 12, format: "AEP", version: "After Effects 2020+", image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 430, rating: 4.8
  },
  {
    id: "p06", slug: "creator-sound-library", title: "Creator Sound Library",
    category: "Sound Effects", software: "Universal",
    description: "A versatile collection of clean sound effects, transitions and subtle accents for polished video storytelling.",
    priceMGA: 10000, priceEUR: 16, format: "WAV", version: "48 kHz · 24-bit", image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 980, rating: 4.9
  },
  {
    id: "p07", slug: "social-reel-scenes", title: "Social Reel Scenes",
    category: "Openers", software: "Premiere Pro",
    description: "Dynamic vertical video scenes made for social campaigns, product showcases and creator reels. Replace media and text in minutes.",
    priceMGA: 11000, priceEUR: 18, format: "PRPROJ", version: "Premiere Pro 2022+", image: "https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 720, rating: 4.8
  },
  {
    id: "p08", slug: "studio-essentials-bundle", title: "Studio Essentials Bundle",
    category: "Bundles", software: "Universal",
    description: "A practical starter bundle with titles, transitions, overlays and sound accents for everyday editing projects.",
    priceMGA: 22000, priceEUR: 35, oldPriceEUR: 59, badge: "VALUE PACK",
    format: "MULTI-FORMAT", version: "Multiple apps", image: "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=1200&q=85",
    preview: "", downloads: 350, rating: 5, featured: true
  }
];

export const software = ["All software", "After Effects", "Premiere Pro", "DaVinci Resolve", "Final Cut Pro", "Sony Vegas", "Universal"];
export const formatPrice = (amount: number, currency: "MGA" | "EUR") =>
  currency === "MGA"
    ? new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount) + " Ar"
    : new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(amount);
