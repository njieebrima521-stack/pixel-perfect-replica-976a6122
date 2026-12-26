import { createFileRoute } from "@tanstack/react-router";
import { SearchPage } from "@/features/marketplace/pages";
export const Route = createFileRoute("/search")({
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    q?: string;
    category?: string;
    sort?: string;
    fits?: string;
    saved?: string;
    sellerType?: string;
    condition?: string;
    location?: string;
    vin?: string;
    make?: string;
    model?: string;
    year?: string;
    engine?: string;
    available?: string;
  } => ({
    ...Object.fromEntries(
      [
        "sellerType",
        "condition",
        "location",
        "vin",
        "make",
        "model",
        "year",
        "engine",
        "available",
      ].flatMap((key) => (typeof s[key] === "string" ? [[key, s[key]]] : [])),
    ),
    ...(typeof s["saved"] === "string" ? { saved: s["saved"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
    ...(typeof s["fits"] === "string" ? { fits: s["fits"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Search | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Search | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});
