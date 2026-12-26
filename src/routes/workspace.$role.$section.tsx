import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/features/marketplace/workspace";
export const Route = createFileRoute("/workspace/$role/$section")({
  head: () => ({
    meta: [
      { title: "Workspace | DEPANEH" },
      {
        name: "description",
        content: "Discover automotive spare parts and trusted Gambian dealers on DEPANEH.",
      },
      { property: "og:title", content: "Workspace | DEPANEH" },
      {
        property: "og:description",
        content: "The right part. The right place. Automotive parts for every journey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WorkspacePage,
});
