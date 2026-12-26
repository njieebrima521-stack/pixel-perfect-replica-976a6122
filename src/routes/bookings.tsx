import { createFileRoute } from "@tanstack/react-router";
import { BookingsPage } from "@/features/marketplace/booking-ui";
export const Route = createFileRoute("/bookings")({
  head: () => ({
    meta: [
      { title: "My Bookings | DEPANEH" },
      { name: "description", content: "Request and manage mechanical assistance in The Gambia." },
      { property: "og:title", content: "My Bookings | DEPANEH" },
      { property: "og:description", content: "Connect with local mechanical expertise." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingsPage,
});
