import { createServerFn } from "@tanstack/react-start";

/**
 * Short-lived image links for published products only. The bucket has no visitor read rule, so
 * this is the single way a visitor reaches a product photo; hidden products are never signed.
 */
export const getProductImageUrls = createServerFn({ method: "GET" }).handler(async (): Promise<Record<string, string>> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: products, error } = await supabaseAdmin.from("products").select("image_path").eq("active", true).not("image_path", "is", null);
  if (error) return {};
  const paths = products.flatMap((p) => (p.image_path ? [p.image_path] : []));
  if (!paths.length) return {};
  const { data } = await supabaseAdmin.storage.from("product-images").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).flatMap((x) => (x.path && x.signedUrl ? [[x.path, x.signedUrl]] : [])));
});

/** Same rule for the ad banners at the top of the home page: only published banners are signed. */
export const getBannerImageUrls = createServerFn({ method: "GET" }).handler(async (): Promise<Record<string, string>> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: banners, error } = await supabaseAdmin.from("banners").select("image_path").eq("active", true).not("image_path", "is", null);
  if (error) return {};
  const paths = banners.flatMap((b) => (b.image_path ? [b.image_path] : []));
  if (!paths.length) return {};
  const { data } = await supabaseAdmin.storage.from("product-images").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).flatMap((x) => (x.path && x.signedUrl ? [[x.path, x.signedUrl]] : [])));
});

/** The owner's background photo: signed only while the site background is set to it, and only from the site folder. */
export const getSiteBackgroundUrl = createServerFn({ method: "GET" }).handler(async (): Promise<string | null> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { buildLook } = await import("@/lib/site-look");
  const { data, error } = await supabaseAdmin.from("site_settings").select("key,text_value").in("key", ["site_background", "site_background_image"]);
  if (error) return null;
  const value = (key: string) => data.find((x) => x.key === key)?.text_value;
  const look = buildLook({ background: value("site_background"), imagePath: value("site_background_image") });
  if (look.background !== "image") return null;
  const { data: signed } = await supabaseAdmin.storage.from("product-images").createSignedUrl(look.imagePath, 86400);
  return signed?.signedUrl ?? null;
});
