import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/features/marketplace/pages";
export const Route = createFileRoute("/")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; category?: string; sort?: string; fits?: string } => ({
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
    ...(typeof s["fits"] === "string" ? { fits: s["fits"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Marketplace | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Marketplace | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});
