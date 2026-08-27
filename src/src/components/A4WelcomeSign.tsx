import type { Itinerary } from "@/lib/itinerary";

/**
 * A4 landscape "Welcome Sign" — airport pickup placard / document cover.
 * Nothing but the brand mark and the client name, centred on the page.
 */
export function A4WelcomeSign({ itinerary }: { itinerary: Itinerary }) {
  const client = itinerary.clientName.trim() || "Our Valued Guests";

  return (
    <div className="etc-doc">
      <div className="etc-page etc-sign-page">
        <span className="etc-sign-frame" />
        <div className="etc-sign-inner">
          <img
            src="/logo.svg"
            alt="Explore Trails Ceylon Tours"
            className="etc-sign-logo"
          />
          <span className="etc-sign-rule" />
          <span className="etc-sign-eyebrow">Welcome to Sri Lanka</span>
          <h1 className="etc-sign-name">{client}</h1>
        </div>
      </div>
    </div>
  );
}
