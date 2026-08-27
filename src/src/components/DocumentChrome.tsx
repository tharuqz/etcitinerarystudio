import { Mail, Phone, Globe } from "lucide-react";
import type { ReactNode } from "react";

export type FactItem = { label: string; value: string; icon?: ReactNode; accent?: boolean };

/**
 * Page-one hero masthead: brand lock-up, gold rule, eyebrow + tour title,
 * and a fact strip carrying the core tour data.
 */
export function DocHero({
  eyebrow,
  title,
  preparedFor,
  facts,
}: {
  eyebrow: string;
  title: string;
  preparedFor?: string;
  facts: FactItem[];
}) {
  return (
    <header className="etc-hero">
      <div className="etc-hero-top">
        <img src="/logo.svg" alt="Explore Trails Ceylon Tours" className="etc-logo" />
        <span className="etc-hero-divider" />
        <div className="etc-hero-lines">
          <span className="etc-hero-eyebrow">{eyebrow}</span>
          <h1 className="etc-hero-title">{title}</h1>
          {preparedFor && (
            <p className="etc-hero-prepared">
              Prepared for <strong>{preparedFor}</strong>
            </p>
          )}
        </div>
      </div>

      <div className="etc-hairline" />

      <div className="etc-facts">
        {facts.map((fact) => (
          <div className="etc-fact" key={fact.label}>
            <span className="etc-fact-label">{fact.label}</span>
            <span className={`etc-fact-value${fact.accent ? " etc-fact-value--accent" : ""}`}>
              {fact.icon}
              {fact.value}
            </span>
          </div>
        ))}
      </div>
      <div className="etc-hairline etc-hairline--thin" />
    </header>
  );
}

/** Slim running head used on continuation pages (no repeated tour details). */
export function DocRunningHead({ title, meta }: { title: string; meta: string }) {
  return (
    <header className="etc-runhead">
      <img src="/logo.svg" alt="" className="etc-runhead-logo" />
      <span className="etc-runhead-title">{title}</span>
      <span className="etc-runhead-meta">{meta}</span>
    </header>
  );
}

export function DocFooter({ page, pages }: { page: number; pages: number }) {
  return (
    <footer className="etc-footer">
      <span className="etc-footer-item">
        <Mail className="etc-footer-icon" /> info@exploretrailsceylontours.com
      </span>
      <span className="etc-footer-item">
        <Phone className="etc-footer-icon" /> +94 70 107 0007
      </span>
      <span className="etc-footer-item">
        <Globe className="etc-footer-icon" /> exploretrailsceylontours.com
      </span>
      <span className="etc-footer-page">
        EXPLORE TRAILS · CEYLON TOURS · PAGE {page} OF {pages}
      </span>
    </footer>
  );
}
