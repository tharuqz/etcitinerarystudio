import { ChevronRight, Moon, CalendarDays, Clock, Users, Hash } from "lucide-react";
import skylineAsset from "@/assets/skyline.png.asset.json";
import { DocFooter, DocHero, DocRunningHead } from "@/components/DocumentChrome";
import {
  dayDateLabel,
  paginate,
  routeSegments,
  tourDuration,
  tourPeriod,
  type Day,
  type Itinerary,
} from "@/lib/itinerary";


function DayCard({ day, dateLabel }: { day: Day; dateLabel: string }) {
  const segments = routeSegments(day.title);
  return (
    <div className="etc-day-card">
      <div className="etc-day-badge">
        <span className="etc-day-badge-label">DAY</span>
        <span className="etc-day-badge-number">{String(day.dayNumber).padStart(2, "0")}</span>
        <span className="etc-day-badge-rule" />
        <span className="etc-day-badge-date">{dateLabel}</span>
      </div>
      <div className="etc-day-body">
        <div className="etc-day-head">
          <h3 className="etc-day-route">
            {segments.map((segment, i) => (
              <span key={i} className="etc-route-segment">
                {i > 0 && <ChevronRight className="etc-route-arrow" strokeWidth={3} />}
                <span>{segment}</span>
              </span>
            ))}
          </h3>
          {day.overnight && (
            <span className="etc-overnight">
              <Moon className="etc-overnight-icon" strokeWidth={2} />
              {day.overnight}
            </span>
          )}
        </div>
        <p className="etc-day-text">{day.description}</p>
      </div>
    </div>
  );
}

export function A4Document({ itinerary }: { itinerary: Itinerary }) {
  const pages = paginate(itinerary.days);
  const period = tourPeriod(itinerary.startDate, itinerary.endDate);
  const duration = tourDuration(itinerary.startDate, itinerary.endDate);

  let running = 0;

  return (
    <div className="etc-doc">
      {pages.map((pageDays, pageIndex) => {
        const startIndex = running;
        running += pageDays.length;
        const isFirst = pageIndex === 0;
        const isLast = pageIndex === pages.length - 1;

        return (
          <article className="etc-page" key={pageIndex}>
            <div className="etc-page-inner">

              {isFirst ? (
                <>
                  <DocHero
                    eyebrow="Bespoke Tour Itinerary"
                    title={itinerary.tourName}
                    preparedFor={itinerary.clientName || "Valued Guest"}
                    facts={[
                      {
                        label: "Tour Reference",
                        value: itinerary.reference,
                        accent: true,
                        icon: <Hash className="etc-fact-icon" />,
                      },
                      {
                        label: "Party",
                        value: itinerary.pax || "To be advised",
                        icon: <Users className="etc-fact-icon" />,
                      },
                      {
                        label: "Tour Period",
                        value: period,
                        icon: <CalendarDays className="etc-fact-icon" />,
                      },
                      {
                        label: "Duration",
                        value: duration,
                        icon: <Clock className="etc-fact-icon" />,
                      },
                    ]}
                  />

                  {itinerary.subtitle && <p className="etc-subtitle">{itinerary.subtitle}</p>}

                  <div className="etc-flights">
                    <div className="etc-flight">
                      <span className="etc-flight-label">Arrival</span>
                      <span className="etc-flight-value">{itinerary.arrival || "To be advised"}</span>
                    </div>
                    <div className="etc-flight">
                      <span className="etc-flight-label">Departure</span>
                      <span className="etc-flight-value">{itinerary.departure || "To be advised"}</span>
                    </div>
                  </div>
                </>
              ) : (
                <DocRunningHead title={itinerary.tourName} meta={`${itinerary.reference} · ${period}`} />
              )}


              <div className="etc-days">
                {pageDays.map((day, i) => (
                  <DayCard
                    key={day.id}
                    day={day}
                    dateLabel={dayDateLabel(itinerary.startDate, startIndex + i)}
                  />
                ))}
              </div>

              {isLast && (
                <div className="etc-closing-slot" aria-hidden="true">
                  <div className="etc-closing">
                    <div className="etc-closing-mark">
                      <span className="etc-closing-name">EXPLORE TRAILS</span>
                      <span className="etc-closing-sub">CEYLON TOURS</span>
                    </div>
                    <div className="etc-skyline">
                      <img src={skylineAsset.url} alt="" />
                    </div>
                  </div>
                </div>
              )}

              <DocFooter page={pageIndex + 1} pages={pages.length} />

            </div>
          </article>
        );
      })}
    </div>
  );
}
