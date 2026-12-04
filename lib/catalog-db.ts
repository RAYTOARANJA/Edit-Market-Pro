import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/catalog";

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
  categories: { name: string; software: string | null } | { name: string; software: string | null }[] | null;
};

function mapProduct(row: DbProduct): Product {
  const categoryRow = Array.isArray(row.categories) ? row.categories[0] : row.categories;
  const priceMGA = Number(row.price_mga || 0);
  const priceEUR = Number(row.price_eur || 0);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: categoryRow?.name || "Uncategorized",
    software: row.software || categoryRow?.software || "Universal",
    description: row.description || "",
    priceMGA,
    priceEUR,
    oldPriceEUR: row.old_price_eur == null ? undefined : Number(row.old_price_eur),
    format: (row.formats || []).join(" · ") || "Digital file",
    version: (row.compatibility || []).join(", ") || "See product details",
    image: row.thumbnail_url || row.preview_image_url || "",
    preview: row.preview_video_url || "",
    downloads: Number(row.downloads || 0),
    rating: Number(row.rating || 0),
    featured: Boolean(row.is_featured),
  };
}

export async function getPublishedProducts(): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id,slug,title,description,software,price_mga,price_eur,old_price_eur,formats,compatibility,thumbnail_url,preview_image_url,preview_video_url,downloads,rating,is_featured,categories(name,software)")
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

export async function getActiveCategoryNames(): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Unable to load marketplace categories:", error.message);
    return [];
  }
  return (data || []).map((row) => row.name);
}
