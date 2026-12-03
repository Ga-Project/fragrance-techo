import type { MetadataRoute } from "next";
import { PAGE_PATHS, siteUrl } from "../lib/site";

// static export では out/sitemap.xml として書き出される。
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_PATHS.map((path) => ({ url: siteUrl(path) }));
}
