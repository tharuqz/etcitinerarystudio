import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * The studio has no public homepage — the PIN screen is the front door.
 */
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
  head: () => ({
    meta: [
      { title: "ETTC Itinerary Studio · PIN Access" },
      {
        name: "description",
        content:
          "Internal studio for Explore Trails Ceylon Tours — enter your PIN to build branded A4 itineraries, invoices and airport welcome signs.",
      },
      { property: "og:title", content: "ETTC Itinerary Studio · PIN Access" },
      {
        property: "og:description",
        content: "Enter your PIN to open the ETTC Itinerary Studio workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/auth" }],
  }),
  component: () => null,
});
