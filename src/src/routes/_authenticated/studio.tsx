import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  FileDown,
  ChevronDown,
  FileText,
  Library,
  Map,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Save,
  Trash2,
  Upload,
  UserSquare2,
  LogOut,
} from "lucide-react";
import { A4Document } from "@/components/A4Document";
import { A4Invoice } from "@/components/A4Invoice";
import { A4WelcomeSign } from "@/components/A4WelcomeSign";
import { supabase } from "@/integrations/supabase/client";
import {
  createItinerary,
  deleteItinerary as deleteItineraryRow,
  fetchItineraries,
  saveItinerary,
} from "@/lib/itinerary-store";
import {
  createDayTemplate,
  deleteDayTemplate,
  fetchDayLibrary,
  saveDayTemplate,
} from "@/lib/day-library-store";
import {
  dayDateLabel,
  emptyItinerary,
  generateReference,
  invoiceTotals,
  money,
  normalizeItinerary,
  referenceLetter,
  tourDuration,
  tourPeriod,
  TOUR_NAME_SUGGESTIONS,
  uid,
  type Day,
  type DayTemplate,
  type Invoice,
  type InvoiceLine,
  itineraryFromImport,
  type Itinerary,
} from "@/lib/itinerary";
import { errorMessage } from "@/lib/error-message";


export const Route = createFileRoute("/_authenticated/studio")({
  component: Studio,
  head: () => ({
    meta: [
      { title: "ETTC Itinerary Studio — Explore Trails Ceylon Tours" },
      {
        name: "description",
        content:
          "Build, manage and export branded A4 travel itineraries for Explore Trails Ceylon Tours in minutes.",
      },
      { property: "og:title", content: "ETTC Itinerary Studio — Explore Trails Ceylon Tours" },
      {
        property: "og:description",
        content: "Build, manage and export branded A4 travel itineraries in minutes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/studio" }],
  }),
});

type PreviewView = "itinerary" | "invoice" | "welcome";

function Studio() {
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [itineraries, setItineraries] = useState<Itinerary[]>(() => [emptyItinerary()]);
  const [activeId, setActiveId] = useState<string>(() => "");
  const [zoom, setZoom] = useState(0.55);
  const [view, setView] = useState<PreviewView>("itinerary");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const previewRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState({ tour: true, library: false, days: true });
  const toggleSection = (key: "tour" | "library" | "days") =>
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const [library, setLibrary] = useState<DayTemplate[]>([]);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const templateTimerRef = useRef<number | undefined>(undefined);

  // Load the reusable Day Library from the cloud.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const entries = await fetchDayLibrary();
        if (!cancelled) setLibrary(entries);
      } catch (error) {
        console.error(error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateTemplate = (id: string, patch: Partial<DayTemplate>) => {
    let next: DayTemplate | undefined;
    setLibrary((list) =>
      list.map((t) => {
        if (t.id !== id) return t;
        next = { ...t, ...patch };
        return next;
      }),
    );
    window.clearTimeout(templateTimerRef.current);
    templateTimerRef.current = window.setTimeout(() => {
      if (next) void saveDayTemplate(next).catch((error) => console.error(error));
    }, 600);
  };

  const addTemplate = async (seed?: Omit<Day, "id" | "dayNumber">) => {
    try {
      const created = await createDayTemplate(
        {
          title: seed?.title ?? "New Day Template",
          description: seed?.description ?? "",
          overnight: seed?.overnight ?? "",
        },
        library.length,
      );
      setLibrary((list) => [...list, created]);
      if (!seed) setEditingTemplateId(created.id);
      return created;
    } catch (error) {
      console.error(error);
      window.alert(`Could not save this template.\n\n${errorMessage(error)}`);
      return null;
    }
  };

  const removeTemplate = async (id: string) => {
    if (!window.confirm("Delete this day template from your library?")) return;
    try {
      await deleteDayTemplate(id);
      setLibrary((list) => list.filter((t) => t.id !== id));
      setEditingTemplateId(null);
    } catch (error) {
      console.error(error);
      window.alert(`Could not delete this template.\n\n${errorMessage(error)}`);
    }
  };




  // Load the signed-in user's itineraries from the cloud.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let all = await fetchItineraries();
        if (all.length === 0) all = [await createItinerary()];
        if (cancelled) return;
        setItineraries(all);
        setActiveId(all[0]!.id);
      } catch (error) {
        console.error(error);
        window.alert(`Could not load your itineraries.\n\n${errorMessage(error)}`);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced autosave of the itinerary currently being edited.
  const dirtyRef = useRef<Itinerary | null>(null);
  useEffect(() => {
    if (!hydrated || !dirtyRef.current) return;
    const snapshot = dirtyRef.current;
    setSaving(true);
    const timer = window.setTimeout(() => {
      saveItinerary(snapshot)
        .catch((error) => console.error(error))
        .finally(() => setSaving(false));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [itineraries, hydrated]);

  // Fit the A4 preview to the available width on phones/tablets.
  useEffect(() => {
    const fit = () => {
      const el = previewRef.current;
      if (!el) return;
      const pageWidthPx = (view === "welcome" ? 297 : 210) * (96 / 25.4); // 210mm in CSS px
      const padding = window.innerWidth < 640 ? 24 : window.innerWidth < 1024 ? 48 : 64;
      const available = el.clientWidth - padding;
      if (window.innerWidth >= 1024) return;
      setZoom(Math.max(0.25, Math.min(1, available / pageWidthPx)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [hydrated, pane, view]);

  const active = useMemo(
    () => itineraries.find((i) => i.id === activeId) ?? itineraries[0]!,
    [itineraries, activeId],
  );

  const update = (patch: Partial<Itinerary>) =>
    setItineraries((list) =>
      list.map((i) => {
        if (i.id !== active.id) return i;
        const next = { ...i, ...patch, updatedAt: Date.now() };
        dirtyRef.current = next;
        return next;
      }),
    );

  const renumber = (days: Day[]) => days.map((d, i) => ({ ...d, dayNumber: i + 1 }));

  const updateDay = (id: string, patch: Partial<Day>) =>
    update({ days: active.days.map((d) => (d.id === id ? { ...d, ...patch } : d)) });

  const moveDay = (index: number, delta: number) => {
    const next = active.days.slice();
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item!);
    update({ days: renumber(next) });
  };

  const removeDay = (id: string) =>
    update({ days: renumber(active.days.filter((d) => d.id !== id)) });

  const addDay = (seed?: Omit<Day, "id" | "dayNumber">) =>
    update({
      days: renumber([
        ...active.days,
        {
          id: uid(),
          dayNumber: active.days.length + 1,
          title: seed?.title ?? "New Day",
          description: seed?.description ?? "",
          overnight: seed?.overnight ?? "",
        },
      ]),
    });

  const duplicateDay = (index: number) => {
    const next = active.days.slice();
    next.splice(index + 1, 0, { ...next[index]!, id: uid() });
    update({ days: renumber(next) });
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const importJson = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text()) as Record<string, unknown>;
      const patch = itineraryFromImport(raw);
      update(patch);
    } catch {
      window.alert("That file could not be read. Please upload a valid itinerary JSON file.");
    }
  };

  const newItinerary = async () => {
    try {
      const fresh = await createItinerary();
      setItineraries((list) => [fresh, ...list]);
      setActiveId(fresh.id);
    } catch (error) {
      console.error(error);
      window.alert(`Could not create a new itinerary.\n\n${errorMessage(error)}`);
    }
  };

  const deleteItinerary = async () => {
    if (!window.confirm(`Delete "${active.tourName}"? This cannot be undone.`)) return;
    const removedId = active.id;
    try {
      await deleteItineraryRow(removedId);
      const remaining = itineraries.filter((i) => i.id !== removedId);
      const result = remaining.length > 0 ? remaining : [await createItinerary()];
      dirtyRef.current = null;
      setItineraries(result);
      setActiveId(result[0]!.id);
    } catch (error) {
      console.error(error);
      window.alert(`Could not delete this itinerary.\n\n${errorMessage(error)}`);
    }
  };

  // The browser's print-to-PDF dialog uses document.title as the file name.
  const exportPdf = () => {
    const base =
      (view === "invoice"
        ? active.invoice.billTo || active.clientName
        : active.clientName) || active.tourName || "Itinerary";
    const safe = base.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
    const previous = document.title;
    document.title = safe;
    const restore = () => {
      document.title = previous;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    window.setTimeout(restore, 1000);
  };

  const updateInvoice = (patch: Partial<Invoice>) => update({ invoice: { ...active.invoice, ...patch } });


  const updateLine = (id: string, patch: Partial<InvoiceLine>) =>
    updateInvoice({
      lines: active.invoice.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });

  const addLine = () =>
    updateInvoice({
      lines: [...active.invoice.lines, { id: uid(), description: "New line item", note: "", qty: 1, unitPrice: 0 }],
    });

  const removeLine = (id: string) =>
    updateInvoice({ lines: active.invoice.lines.filter((l) => l.id !== id) });

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const totals = invoiceTotals(active.invoice);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const onDrop = (index: number) => {
    if (dragIndex === null || dragIndex === index) return;
    const next = active.days.slice();
    const [item] = next.splice(dragIndex, 1);
    next.splice(index, 0, item!);
    update({ days: renumber(next) });
    setDragIndex(null);
  };

  return (
    <div className="flex h-screen flex-col bg-cream text-ink">
      {/* Top bar */}
      <header className="etc-no-print etc-topbar flex flex-wrap items-center gap-2 px-3 py-2 sm:px-4 sm:py-3">
        <div className="flex items-center gap-2 sm:mr-3">
          <BookOpen className="h-5 w-5 text-accent" />
          <span className="font-display text-[11px] font-extrabold tracking-[0.18em] text-cream uppercase sm:text-sm">
            ETTC Itinerary Studio
          </span>
        </div>
        <select
          className="etc-input w-full min-w-0 sm:w-auto sm:max-w-[16rem]"
          value={active.id}
          onChange={(e) => setActiveId(e.target.value)}
        >
          {itineraries.map((i) => (
            <option key={i.id} value={i.id}>
              {(i.clientName?.trim() || "Unnamed client") + " · " + i.reference}
            </option>
          ))}
        </select>
        <button className="etc-btn-secondary" onClick={() => void newItinerary()}>
          <Plus className="h-4 w-4" /> New
        </button>
        <button className="etc-btn-secondary" onClick={() => fileInputRef.current?.click()}>
          <Upload className="h-4 w-4" /> Import JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importJson(file);
            e.target.value = "";
          }}
        />
        <button className="etc-btn-secondary" onClick={() => void deleteItinerary()}>
          <Trash2 className="h-4 w-4" /> Delete
        </button>
        <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 lg:ml-auto lg:w-auto">
          <div className="etc-toggle" role="tablist" aria-label="Preview document">
            <button
              role="tab"
              aria-selected={view === "itinerary"}
              data-active={view === "itinerary"}
              className="etc-toggle-btn"
              onClick={() => setView("itinerary")}
            >
              <Map className="h-3.5 w-3.5" /> Itinerary
            </button>
            <button
              role="tab"
              aria-selected={view === "invoice"}
              data-active={view === "invoice"}
              className="etc-toggle-btn"
              onClick={() => setView("invoice")}
            >
              <Receipt className="h-3.5 w-3.5" /> Invoice
            </button>
            <button
              role="tab"
              aria-selected={view === "welcome"}
              data-active={view === "welcome"}
              className="etc-toggle-btn"
              onClick={() => setView("welcome")}
            >
              <UserSquare2 className="h-3.5 w-3.5" /> Welcome Sign
            </button>
          </div>

          {/* Edit / Preview switch — small screens only */}
          <div className="etc-toggle lg:hidden" role="tablist" aria-label="Workspace pane">
            <button
              role="tab"
              aria-selected={pane === "edit"}
              data-active={pane === "edit"}
              className="etc-toggle-btn"
              onClick={() => setPane("edit")}
            >
              <FileText className="h-3.5 w-3.5" /> Edit
            </button>
            <button
              role="tab"
              aria-selected={pane === "preview"}
              data-active={pane === "preview"}
              className="etc-toggle-btn"
              onClick={() => setPane("preview")}
            >
              <BookOpen className="h-3.5 w-3.5" /> Preview
            </button>
          </div>

          <label className="hidden items-center gap-2 text-[11px] font-semibold tracking-wide text-cream/80 uppercase lg:flex">
            Zoom
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="accent-gold"
            />
          </label>
          <button
            className="etc-btn-primary ml-auto lg:ml-0"
            onClick={exportPdf}
          >
            <Printer className="h-4 w-4" /> Export PDF
          </button>
          <button className="etc-btn-secondary" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" /> Sign out
          </button>

        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Builder panel */}
        <aside
          className={`etc-no-print etc-panel w-full shrink-0 space-y-4 overflow-y-auto p-3 sm:p-4 lg:w-[430px] ${
            pane === "edit" ? "block" : "hidden"
          } lg:block`}
        >
          <section className="etc-card space-y-3">
            <button
              className="flex w-full items-center gap-1 text-left"
              onClick={() => toggleSection("tour")}
            >
              <ChevronDown
                className={`h-3.5 w-3.5 text-gold transition-transform ${open.tour ? "" : "-rotate-90"}`}
              />
              <h2 className="etc-section-title">Tour Details</h2>
            </button>
            {open.tour && (
            <>
            <div>
              <label className="etc-label">Tour Name</label>
              <input
                className="etc-input"
                list="etc-tour-name-suggestions"
                placeholder="Pick a suggestion or type your own"
                value={active.tourName}
                onChange={(e) => update({ tourName: e.target.value })}
              />
              <datalist id="etc-tour-name-suggestions">
                {TOUR_NAME_SUGGESTIONS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <select
                className="etc-input mt-2"
                aria-label="Pick a default tour name"
                value=""
                onChange={(e) => {
                  if (e.target.value) update({ tourName: e.target.value });
                }}
              >
                <option value="">Choose from default tour names…</option>
                {TOUR_NAME_SUGGESTIONS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="etc-label flex items-center justify-between gap-2">
                  <span>Reference</span>
                  <button
                    type="button"
                    className="text-[10px] font-bold tracking-[0.12em] text-accent-deep uppercase hover:underline"
                    onClick={() =>
                      update({ reference: generateReference(active.startDate) })
                    }
                  >
                    Auto
                  </button>
                </label>
                <input
                  className="etc-input"
                  value={active.reference}
                  onChange={(e) => update({ reference: e.target.value })}
                />
              </div>
              <div>
                <label className="etc-label">Guests</label>
                <input
                  className="etc-input"
                  value={active.pax}
                  onChange={(e) => update({ pax: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="etc-label">Client Name</label>
              <input
                className="etc-input"
                value={active.clientName}
                onChange={(e) => update({ clientName: e.target.value })}
              />
            </div>
            <div>
              <label className="etc-label">Intro Line</label>
              <textarea
                className="etc-input"
                style={{ minHeight: "4rem" }}
                value={active.subtitle}
                onChange={(e) => update({ subtitle: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="etc-label">Start Date</label>
                <input
                  type="date"
                  className="etc-input"
                  value={active.startDate}
                  onChange={(e) =>
                    update({
                      startDate: e.target.value,
                      reference: generateReference(
                        e.target.value,
                        referenceLetter(active.reference),
                      ),
                    })
                  }
                />
              </div>
              <div>
                <label className="etc-label">End Date</label>
                <input
                  type="date"
                  className="etc-input"
                  value={active.endDate}
                  onChange={(e) => update({ endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="rounded-lg border border-cream-deep bg-cream px-3 py-2 text-[12px] font-semibold text-navy">
              <div>{tourPeriod(active.startDate, active.endDate)}</div>
              <div className="text-gold">{tourDuration(active.startDate, active.endDate)}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="etc-label">Arrival</label>
                <input
                  className="etc-input"
                  value={active.arrival}
                  onChange={(e) => update({ arrival: e.target.value })}
                />
              </div>
              <div>
                <label className="etc-label">Departure</label>
                <input
                  className="etc-input"
                  value={active.departure}
                  onChange={(e) => update({ departure: e.target.value })}
                />
              </div>
            </div>
            </>
            )}
          </section>

          {view === "itinerary" && (
            <>
          <section className="etc-card space-y-3">

            <div className="flex items-center justify-between">
              <button
                className="flex min-w-0 flex-1 items-center gap-1 text-left"
                onClick={() => toggleSection("library")}
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-gold transition-transform ${open.library ? "" : "-rotate-90"}`}
                />
                <h2 className="etc-section-title">
                  <Library className="mr-1 inline h-3.5 w-3.5 text-gold" /> Day Library ·{" "}
                  {library.length}
                </h2>
              </button>
              <button className="etc-btn-ghost" onClick={() => void addTemplate()}>
                <Plus className="h-4 w-4" /> New Template
              </button>
            </div>
            {open.library && (
            <>
            <p className="font-body text-[11px] text-ink/60">
              Click a template to add it as a day. Use the pencil to edit or save any day back to
              the library.
            </p>
            <div className="space-y-2">
              {library.map((entry) =>
                editingTemplateId === entry.id ? (
                  <div
                    key={entry.id}
                    className="space-y-2 rounded-lg border border-gold bg-white px-3 py-2"
                  >
                    <div>
                      <label className="etc-label">Template Title</label>
                      <input
                        className="etc-input"
                        value={entry.title}
                        onChange={(e) => updateTemplate(entry.id, { title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="etc-label">Description</label>
                      <textarea
                        className="etc-input"
                        style={{ minHeight: "6rem" }}
                        value={entry.description}
                        onChange={(e) => updateTemplate(entry.id, { description: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="etc-label">Overnight</label>
                      <input
                        className="etc-input"
                        value={entry.overnight}
                        onChange={(e) => updateTemplate(entry.id, { overnight: e.target.value })}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="etc-btn-secondary"
                        onClick={() => setEditingTemplateId(null)}
                      >
                        <Check className="h-3.5 w-3.5" /> Done
                      </button>
                      <button
                        className="etc-btn-ghost ml-auto"
                        onClick={() => void removeTemplate(entry.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={entry.id}
                    className="flex items-start gap-2 rounded-lg border border-cream-deep bg-white px-3 py-2 transition-colors hover:border-gold"
                  >
                    <button
                      onClick={() => addDay(entry)}
                      className="min-w-0 flex-1 text-left"
                      title="Add this day to the itinerary"
                    >
                      <div className="text-[12px] font-bold text-navy">
                        {entry.title || "Untitled template"}
                      </div>
                      <div className="mt-0.5 line-clamp-2 font-body text-[11px] text-ink/70">
                        {entry.description}
                      </div>
                    </button>
                    <button
                      className="etc-btn-ghost !px-2 !py-1"
                      title="Edit template"
                      onClick={() => setEditingTemplateId(entry.id)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              )}
              {library.length === 0 && (
                <p className="font-body text-[11px] text-ink/50">
                  Your library is empty — add a template to get started.
                </p>
              )}
            </div>
            </>
            )}
          </section>

          <section className="etc-card space-y-3">
            <div className="flex items-center justify-between">
              <button
                className="flex min-w-0 flex-1 items-center gap-1 text-left"
                onClick={() => toggleSection("days")}
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 text-gold transition-transform ${open.days ? "" : "-rotate-90"}`}
                />
                <h2 className="etc-section-title">Day Editor · {active.days.length} days</h2>
              </button>
              <button className="etc-btn-ghost" onClick={() => addDay()}>
                <Plus className="h-4 w-4" /> Add Day
              </button>
            </div>
            {open.days && (
            <div className="space-y-3">
              {active.days.map((day, index) => (
                <div
                  key={day.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(index)}
                  className="rounded-lg border border-cream-deep bg-cream p-3"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded bg-navy px-2 py-1 text-[11px] font-bold text-cream">
                      Day {String(day.dayNumber).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-semibold text-gold">
                      {dayDateLabel(active.startDate, index)}
                    </span>
                    <div className="ml-auto flex items-center gap-1">
                      <button className="etc-btn-ghost !px-2 !py-1" onClick={() => moveDay(index, -1)}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button className="etc-btn-ghost !px-2 !py-1" onClick={() => moveDay(index, 1)}>
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button className="etc-btn-ghost !px-2 !py-1" onClick={() => duplicateDay(index)}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        className="etc-btn-ghost !px-2 !py-1"
                        title="Save this day to your Day Library"
                        onClick={() => void addTemplate(day)}
                      >
                        <Save className="h-3.5 w-3.5" />
                      </button>
                      <button className="etc-btn-ghost !px-2 !py-1" onClick={() => removeDay(day.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    className="etc-input mb-2"
                    placeholder="Route / Title — use → between stops"
                    value={day.title}
                    onChange={(e) => updateDay(day.id, { title: e.target.value })}
                  />
                  <textarea
                    className="etc-input mb-2"
                    placeholder="Description"
                    value={day.description}
                    onChange={(e) => updateDay(day.id, { description: e.target.value })}
                  />
                  <input
                    className="etc-input"
                    placeholder="Overnight location"
                    value={day.overnight}
                    onChange={(e) => updateDay(day.id, { overnight: e.target.value })}
                  />
                </div>
              ))}
            </div>
            )}
          </section>
            </>
          )}

          {view === "invoice" && (
            <>
              <section className="etc-card space-y-3">
                <h2 className="etc-section-title">
                  <FileText className="mr-1 inline h-3.5 w-3.5 text-gold" /> Invoice Details
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="etc-label">Invoice No.</label>
                    <input
                      className="etc-input"
                      value={active.invoice.number}
                      onChange={(e) => updateInvoice({ number: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Status</label>
                    <input
                      className="etc-input"
                      placeholder="Proforma / Paid"
                      value={active.invoice.status}
                      onChange={(e) => updateInvoice({ status: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Issue Date</label>
                    <input
                      type="date"
                      className="etc-input"
                      value={active.invoice.issueDate}
                      onChange={(e) => updateInvoice({ issueDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Due Date</label>
                    <input
                      type="date"
                      className="etc-input"
                      value={active.invoice.dueDate}
                      onChange={(e) => updateInvoice({ dueDate: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="etc-label">Billed To</label>
                  <input
                    className="etc-input"
                    placeholder={active.clientName}
                    value={active.invoice.billTo}
                    onChange={(e) => updateInvoice({ billTo: e.target.value })}
                  />
                </div>
                <div>
                  <label className="etc-label">Billing Address</label>
                  <textarea
                    className="etc-input"
                    style={{ minHeight: "4.5rem" }}
                    value={active.invoice.billToAddress}
                    onChange={(e) => updateInvoice({ billToAddress: e.target.value })}
                  />
                </div>
              </section>

              <section className="etc-card space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="etc-section-title">Line Items</h2>
                  <button className="etc-btn-ghost" onClick={addLine}>
                    <Plus className="h-4 w-4" /> Add Item
                  </button>
                </div>
                <div className="space-y-3">
                  {active.invoice.lines.map((line, index) => (
                    <div key={line.id} className="rounded-lg border border-cream-deep bg-cream p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="rounded bg-navy px-2 py-1 text-[11px] font-bold text-cream">
                          Item {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[11px] font-semibold text-gold">
                          {money(line.qty * line.unitPrice, active.invoice.currency)}
                        </span>
                        <button
                          className="etc-btn-ghost ml-auto !px-2 !py-1"
                          onClick={() => removeLine(line.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        className="etc-input mb-2"
                        placeholder="Description"
                        value={line.description}
                        onChange={(e) => updateLine(line.id, { description: e.target.value })}
                      />
                      <textarea
                        className="etc-input mb-2"
                        style={{ minHeight: "3.5rem" }}
                        placeholder="Inclusions note (optional)"
                        value={line.note}
                        onChange={(e) => updateLine(line.id, { note: e.target.value })}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="etc-label">Qty</label>
                          <input
                            type="number"
                            min={0}
                            className="etc-input"
                            value={line.qty}
                            onChange={(e) => updateLine(line.id, { qty: Number(e.target.value) })}
                          />
                        </div>
                        <div>
                          <label className="etc-label">Unit Price</label>
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            className="etc-input"
                            value={line.unitPrice}
                            onChange={(e) => updateLine(line.id, { unitPrice: Number(e.target.value) })}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="etc-card space-y-3">
                <h2 className="etc-section-title">Totals &amp; Payment</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="etc-label">Currency</label>
                    <input
                      className="etc-input"
                      value={active.invoice.currency}
                      onChange={(e) => updateInvoice({ currency: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Discount</label>
                    <input
                      type="number"
                      min={0}
                      className="etc-input"
                      value={active.invoice.discount}
                      onChange={(e) => updateInvoice({ discount: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Tax %</label>
                    <input
                      type="number"
                      min={0}
                      className="etc-input"
                      value={active.invoice.taxRate}
                      onChange={(e) => updateInvoice({ taxRate: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Deposit Received</label>
                    <input
                      type="number"
                      min={0}
                      className="etc-input"
                      value={active.invoice.depositPaid}
                      onChange={(e) => updateInvoice({ depositPaid: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-cream-deep bg-cream px-3 py-2 text-[12px] font-semibold text-navy">
                  <div>Total {money(totals.total, active.invoice.currency)}</div>
                  <div className="text-gold">
                    Balance {money(totals.balance, active.invoice.currency)}
                  </div>
                </div>
                <div>
                  <label className="etc-label">Payment Terms</label>
                  <textarea
                    className="etc-input"
                    style={{ minHeight: "6rem" }}
                    value={active.invoice.terms}
                    onChange={(e) => updateInvoice({ terms: e.target.value })}
                  />
                </div>
                <div>
                  <label className="etc-label">
                    Thank-you Note (optional — leave blank to hide)
                  </label>
                  <textarea
                    className="etc-input"
                    style={{ minHeight: "5rem" }}
                    placeholder="Leave empty to omit this line from the invoice"
                    value={active.invoice.thanksNote}
                    onChange={(e) => updateInvoice({ thanksNote: e.target.value })}
                  />
                  <p className="mt-1 text-[11px] text-ink/60">
                    Use <code>{"{invoice}"}</code> to insert the invoice number.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="etc-label">Bank</label>
                    <input
                      className="etc-input"
                      value={active.invoice.bankName}
                      onChange={(e) => updateInvoice({ bankName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Account Name</label>
                    <input
                      className="etc-input"
                      value={active.invoice.accountName}
                      onChange={(e) => updateInvoice({ accountName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">Account No.</label>
                    <input
                      className="etc-input"
                      value={active.invoice.accountNumber}
                      onChange={(e) => updateInvoice({ accountNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="etc-label">SWIFT</label>
                    <input
                      className="etc-input"
                      value={active.invoice.swift}
                      onChange={(e) => updateInvoice({ swift: e.target.value })}
                    />
                  </div>
                </div>
              </section>
            </>
          )}



          <p className="pb-6 text-center text-[11px] text-ink/60">
            <FileDown className="mr-1 inline h-3.5 w-3.5" />
            {saving ? "Saving to the cloud…" : "Saved to your cloud account"} · Export via browser
            print to A4 PDF
          </p>
        </aside>

        {/* Live A4 preview */}
        <main
          ref={previewRef}
          className={`etc-print-root min-h-0 flex-1 overflow-auto etc-shell p-3 sm:p-6 lg:p-8 ${
            pane === "preview" ? "block" : "hidden"
          } lg:block`}
        >
          <div
            className="etc-preview-scale mx-auto"
            style={{ zoom, width: view === "welcome" ? "297mm" : "210mm" }}
          >
            {view === "itinerary" ? (
              <A4Document itinerary={active} />
            ) : view === "invoice" ? (
              <A4Invoice itinerary={active} />
            ) : (
              <A4WelcomeSign itinerary={active} />
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
