import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/features/marketplace/welcome-auth";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Join DEPANEH | Phone Registration" },
      {
        name: "description",
        content: "Join The Gambia’s automotive community using your phone number.",
      },
      { property: "og:title", content: "Join DEPANEH" },
      { property: "og:description", content: "Find parts, sell parts and connect with mechanics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});
