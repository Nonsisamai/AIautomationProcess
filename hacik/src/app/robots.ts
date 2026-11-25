import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/ukazka", "/pre-advokatov", "/podmienky", "/ochrana-udajov"], disallow: ["/api/", "/kontrola/", "/advokat/", "/admin", "/overenie/", "/ucet", "/prehlad"] }],
  };
}
