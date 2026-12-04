import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/catalog";

const isSupabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

type DbProduct = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  software: string | null;
  price_mga: number | string;
  price_eur: number | string;
  old_price_eur: number | string | null;
  formats: string[] | null;
  compatibility: string[] | null;
  thumbnail_url: string | null;
  preview_image_url: string | null;
  preview_video_url: string | null;
  downloads: number | null;
  rating: number | string | null;
  is_featured: boolean;
  required_plan_code: "pro" | "pro_plus" | "elite" | null;
  categories: { name: string; software: string | null } | { name: string; software: string | null }[] | null;
};

function mapProduct(row: DbProduct): Product {
  const categoryRow = Array.isArray(row.categories) ? row.categories[0] : row.categories;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: categoryRow?.name || "Uncategorized",
    software: row.software || categoryRow?.software || "Universal",
    description: row.description || "",
    priceMGA: Number(row.price_mga || 0),
    priceEUR: Number(row.price_eur || 0),
    oldPriceEUR: row.old_price_eur == null ? undefined : Number(row.old_price_eur),
    format: (row.formats || []).join(" · ") || "Digital file",
    version: (row.compatibility || []).join(", ") || "See product details",
    image: row.thumbnail_url || row.preview_image_url || "",
    preview: row.preview_video_url || "",
    downloads: Number(row.downloads || 0),
    rating: Number(row.rating || 0),
    featured: Boolean(row.is_featured),
    requiredPlanCode: row.required_plan_code,
  };
}

export async function getPublishedProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id,slug,title,description,software,price_mga,price_eur,old_price_eur,formats,compatibility,thumbnail_url,preview_image_url,preview_video_url,downloads,rating,is_featured,required_plan_code,categories(name,software)")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Unable to load marketplace products:", error.message);
    return [];
  }
  return ((data || []) as unknown as DbProduct[]).map(mapProduct);
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | null> {
  const products = await getPublishedProducts();
  return products.find((product) => product.slug === slug) || null;
}

export type ActiveCategory = { name: string; slug: string };

export async function getActiveCategories(): Promise<ActiveCategory[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("name,slug")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Unable to load marketplace categories:", error.message);
    return [];
  }
  return (data || []).map((row) => ({ name: row.name, slug: row.slug }));
}

export async function getActiveCategoryNames(): Promise<string[]> {
  return (await getActiveCategories()).map((category) => category.name);
}

export type HomePlan = { n:string; p:string; d:string; f:string[] };

export async function getHomePlans(): Promise<HomePlan[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plans")
    .select("name,description,price_eur,features,is_active,sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Unable to load membership plans:", error.message);
    return [];
  }
  return (data || []).map((row:any) => ({
    n: row.name,
    p: new Intl.NumberFormat("en-IE", { style:"currency", currency:"EUR" }).format(Number(row.price_eur || 0)),
    d: row.description || "Choose the access that fits your creative journey.",
    f: Array.isArray(row.features) ? row.features : [],
  }));
}

export type StorefrontSettings = {
  brand:string; tagline:string; hero:string;
  heroVideoUrl?:string; heroImageUrl?:string; marketplaceBannerUrl?:string;
  categoryBannerUrl?:string; categoryVideoUrl?:string;
  collection1ImageUrl?:string; collection2ImageUrl?:string; collection3ImageUrl?:string;
  collection1VideoUrl?:string; collection2VideoUrl?:string; collection3VideoUrl?:string;
  categoryMedia?:Record<string,{imageUrl?:string;videoUrl?:string}>;
  softwareLogos?:Record<string,string>;
  customFonts?:Array<{name:string;url:string;format:string}>;
  headingFont?:string; bodyFont?:string;
};

export async function getStorefrontSettings(): Promise<StorefrontSettings> {
  const fallback:StorefrontSettings = {
    brand:"Edit Market Pro", tagline:"Discover premium creative resources for every creator.", hero:"Everything you need to make it happen.",
    softwareLogos:{}, customFonts:[]
  };
  if (!isSupabaseConfigured) return fallback;
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_settings").select("value").eq("key","storefront").maybeSingle();
  if (error || !data?.value) return fallback;
  return { ...fallback, ...(data.value as Partial<typeof fallback>) };
}
