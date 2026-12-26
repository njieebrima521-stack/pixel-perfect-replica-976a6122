import { createFileRoute } from "@tanstack/react-router";
import { VehiclesPage } from "@/features/marketplace/pages";
export const Route = createFileRoute("/vehicles")({
  head: () => ({
    meta: [
      { title: "Vehicles | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Vehicles | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VehiclesPage,
});
