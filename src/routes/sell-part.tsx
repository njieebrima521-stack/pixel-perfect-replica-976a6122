import { createFileRoute } from "@tanstack/react-router";
import { SellPartPage } from "@/features/marketplace/listing-ui";
export const Route = createFileRoute("/sell-part")({
  validateSearch: (s: Record<string, unknown>): { edit?: string } =>
    typeof s["edit"] === "string" ? { edit: s["edit"] } : {},
  head: () => ({
    meta: [
      { title: "Sell a Part | DEPANEH" },
      { name: "description", content: "Sell and manage automotive spare parts in The Gambia." },
      { property: "og:title", content: "Sell a Part | DEPANEH" },
      { property: "og:description", content: "Your parts, your marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SellPartPage,
});
