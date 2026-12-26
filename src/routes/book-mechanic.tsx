import { createFileRoute } from "@tanstack/react-router";
import { BookMechanicPage } from "@/features/marketplace/booking-ui";
export const Route = createFileRoute("/book-mechanic")({
  head: () => ({
    meta: [
      { title: "Book a Mechanic | DEPANEH" },
      { name: "description", content: "Request and manage mechanical assistance in The Gambia." },
      { property: "og:title", content: "Book a Mechanic | DEPANEH" },
      { property: "og:description", content: "Connect with local mechanical expertise." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookMechanicPage,
});
