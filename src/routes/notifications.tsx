import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/features/marketplace/pages";
export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Notifications | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});
