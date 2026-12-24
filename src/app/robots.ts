import type { MetadataRoute } from "@/common/routing/metadata";
import { siteUrl } from "@/common/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
