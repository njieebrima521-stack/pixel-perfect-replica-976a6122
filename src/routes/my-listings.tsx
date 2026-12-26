import { createFileRoute } from "@tanstack/react-router";
import { MyListingsPage } from "@/features/marketplace/listing-ui";
export const Route = createFileRoute("/my-listings")({
  head: () => ({
    meta: [
      { title: "My Listings | DEPANEH" },
      { name: "description", content: "Sell and manage automotive spare parts in The Gambia." },
      { property: "og:title", content: "My Listings | DEPANEH" },
      { property: "og:description", content: "Your parts, your marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyListingsPage,
});
