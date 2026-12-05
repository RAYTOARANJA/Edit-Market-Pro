import { unstable_cache } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Product } from "@/lib/catalog";

const isSupabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const productSelect = "id,slug,title,description,software,price_mga,price_eur,old_price_eur,formats,compatibility,thumbnail_url,preview_image_url,preview_video_url,downloads,rating,is_featured,categories(name,software)";

type DbProduct = {
  id:string; slug:string; title:string; description:string|null; software:string|null;
  price_mga:number|string; price_eur:number|string; old_price_eur:number|string|null;
  formats:string[]|null; compatibility:string[]|null; thumbnail_url:string|null;
  preview_image_url:string|null; preview_video_url:string|null; downloads:number|null;
  rating:number|string|null; is_featured:boolean;
  categories:{name:string;software:string|null}|{name:string;software:string|null}[]|null;
};

function publicClient() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key) throw new Error("Public Supabase client is not configured.");
  return createSupabaseClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}

function mapProduct(row:DbProduct):Product {
  const categoryRow=Array.isArray(row.categories)?row.categories[0]:row.categories;
  return {
    id:row.id,slug:row.slug,title:row.title,category:categoryRow?.name||"Uncategorized",
    software:row.software||categoryRow?.software||"Universal",description:row.description||"",
    priceMGA:Number(row.price_mga||0),priceEUR:Number(row.price_eur||0),
    oldPriceEUR:row.old_price_eur==null?undefined:Number(row.old_price_eur),
    format:(row.formats||[]).join(" · ")||"Digital file",
    version:(row.compatibility||[]).join(", ")||"See product details",
    image:row.thumbnail_url||row.preview_image_url||"",preview:row.preview_video_url||"",
    downloads:Number(row.downloads||0),rating:Number(row.rating||0),featured:Boolean(row.is_featured)
  };
}

const cachedPublishedProducts=unstable_cache(async()=>{
  if(!isSupabaseConfigured)return [] as Product[];
  const {data,error}=await publicClient().from("products").select(productSelect).eq("status","published").order("created_at",{ascending:false});
  if(error){console.error("Unable to load marketplace products:",error.message);return [] as Product[];}
  return ((data||[]) as unknown as DbProduct[]).map(mapProduct);
},["emp-published-products"],{revalidate:60});

const cachedProductBySlug=unstable_cache(async(slug:string)=>{
  if(!isSupabaseConfigured)return null;
  const {data,error}=await publicClient().from("products").select(productSelect).eq("status","published").eq("slug",slug).maybeSingle();
  if(error){console.error("Unable to load product:",error.message);return null;}
  return data?mapProduct(data as unknown as DbProduct):null;
},["emp-published-product-by-slug"],{revalidate:60});

const cachedProductsBySoftware=unstable_cache(async(software:string,from:number,to:number)=>{
  if(!isSupabaseConfigured)return {products:[] as Product[],total:0};
  const {data,count,error}=await publicClient().from("products").select(productSelect,{count:"exact"}).eq("status","published").ilike("software",software).order("created_at",{ascending:false}).range(from,to);
  if(error){console.error("Unable to load software products:",error.message);return {products:[] as Product[],total:0};}
  return {products:((data||[]) as unknown as DbProduct[]).map(mapProduct),total:count||0};
},["emp-products-by-software"],{revalidate:60});

const cachedProductsBySoftwareAndTag=unstable_cache(async(software:string,tag:string,from:number,to:number)=>{
  if(!isSupabaseConfigured)return {products:[] as Product[],total:0};
  const pattern="%"+tag.replace(/[,%_]/g," ")+"%";
  const {data,count,error}=await publicClient().from("products").select(productSelect,{count:"exact"}).eq("status","published").ilike("software",software).or("title.ilike."+pattern+",description.ilike."+pattern).order("created_at",{ascending:false}).range(from,to);
  if(error){console.error("Unable to load tag products:",error.message);return {products:[] as Product[],total:0};}
  return {products:((data||[]) as unknown as DbProduct[]).map(mapProduct),total:count||0};
},["emp-products-by-software-tag"],{revalidate:60});

export async function getPublishedProducts():Promise<Product[]>{return cachedPublishedProducts();}
export async function getPublishedProductBySlug(slug:string):Promise<Product|null>{return cachedProductBySlug(slug);}
export async function getPublishedProductsBySoftware(software:string,page=1,pageSize=12){
  return cachedProductsBySoftware(software,(page-1)*pageSize,page*pageSize-1);
}
export async function getPublishedProductsBySoftwareAndTag(software:string,tag:string,page=1,pageSize=12){
  return cachedProductsBySoftwareAndTag(software,tag,(page-1)*pageSize,page*pageSize-1);
}
export async function getActiveCategoryNames():Promise<string[]>{
  if(!isSupabaseConfigured)return [];
  const {data,error}=await publicClient().from("categories").select("name").eq("is_active",true).order("sort_order",{ascending:true});
  if(error){console.error("Unable to load categories:",error.message);return [];}
  return (data||[]).map(row=>row.name);
}
export type HomePlan={n:string;p:string;d:string;f:string[]};
export async function getHomePlans():Promise<HomePlan[]>{
  if(!isSupabaseConfigured)return [];
  const {data,error}=await publicClient().from("plans").select("name,description,price_eur,features,is_active,sort_order").eq("is_active",true).order("sort_order",{ascending:true});
  if(error){console.error("Unable to load plans:",error.message);return [];}
  return (data||[]).map((row:any)=>({n:row.name,p:new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(Number(row.price_eur||0)),d:row.description||"Choose the access that fits your creative journey.",f:Array.isArray(row.features)?row.features:[]}));
}
export async function getStorefrontSettings():Promise<{brand:string;tagline:string;hero:string}>{
  const fallback={brand:"Edit Market Pro",tagline:"Discover premium creative resources for every creator.",hero:"Everything you need to make it happen."};
  if(!isSupabaseConfigured)return fallback;
  const {data,error}=await publicClient().from("site_settings").select("value").eq("key","storefront").maybeSingle();
  if(error||!data?.value)return fallback;
  return {...fallback,...(data.value as Partial<typeof fallback>)};
}
