import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/marketplace/pages";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Settings | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});
