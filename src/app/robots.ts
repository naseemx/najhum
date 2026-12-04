import { siteConfig } from "@/config/site";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/published-content/"],
      disallow: ["/api/", "/admin", "/dashboard/", "/test-ui", "/dashboard_Demo/", "/demo", "/cdn-cgi/l/email-protection"],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
