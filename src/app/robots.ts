import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The app workspace, shared-result viewers and auth flows are either
      // session-only or gated behind sign-in, so they should not be indexed.
      disallow: [
        "/auth",
        "/dashboard",
        "/subjects",
        "/questions",
        "/tests",
        "/results",
        "/analytics",
        "/profile",
        "/share",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}