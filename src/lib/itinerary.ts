export type Day = {
  id: string;
  dayNumber: number;
  title: string;
  description: string;
  overnight: string;
};

export type Itinerary = {
  id: string;
  tourName: string;
  reference: string;
  subtitle: string;
  clientName: string;
  pax: string;
  startDate: string;
  endDate: string;
  arrival: string;
  departure: string;
  days: Day[];
  invoice: Invoice;
  updatedAt: number;
};

export const STORAGE_KEY = "etc-itinerary-studio-v1";

export const uid = () => Math.random().toString(36).slice(2, 10);

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

export function parseDate(value: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${String(n).padStart(2, "0")}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + amount);
  return next;
}

/** e.g. "05th – 21st August 2026" */
export function tourPeriod(start: string, end: string) {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return "Dates to be advised";
  const sameMonth = s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  if (sameMonth) {
    return `${ordinal(s.getUTCDate())} – ${ordinal(e.getUTCDate())} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`;
  }
  if (sameYear) {
    return `${ordinal(s.getUTCDate())} ${MONTHS[s.getUTCMonth()]} – ${ordinal(e.getUTCDate())} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`;
  }
  return `${ordinal(s.getUTCDate())} ${MONTHS[s.getUTCMonth()]} ${s.getUTCFullYear()} – ${ordinal(e.getUTCDate())} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`;
}

/** e.g. "16 Nights / 17 Days" */
/* ============================ Reference number ============================ */

const REF_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function randomLetter() {
  const bytes = new Uint32Array(1);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else bytes[0] = Math.floor(Math.random() * 0xffffffff);
  return REF_LETTERS[bytes[0]! % REF_LETTERS.length]!;
}

/** Pull the letter out of an existing reference so it stays stable per tour. */
export function referenceLetter(reference: string): string | undefined {
  const match = /^ETC-\d{4}([A-Z])\d{2}$/.exec(reference.trim().toUpperCase());
  return match?.[1];
}

/**
 * Automatic reference: start day + start year (2 digits) + random letter + start month.
 * e.g. a tour starting 05 August 2026 → `ETC-0526K08`.
 */
export function generateReference(startDate: string, letter?: string): string {
  const date = parseDate(startDate) ?? new Date();
  const day = String(date.getUTCDate()).padStart(2, "0");
  const year = String(date.getUTCFullYear()).slice(-2);
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `ETC-${day}${year}${letter ?? randomLetter()}${month}`;
}

export function tourDuration(start: string, end: string) {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return "Duration to be advised";
  const nights = Math.max(0, Math.round((e.getTime() - s.getTime()) / 86400000));
  return `${String(nights).padStart(2, "0")} Nights / ${String(nights + 1).padStart(2, "0")} Days`;
}

/** e.g. "05 Aug" for the nth day of the tour */
export function dayDateLabel(start: string, index: number) {
  const s = parseDate(start);
  if (!s) return "—";
  const d = addDays(s, index);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getUTCMonth()]}`;
}

/** Split "Arrival → Wilpattu → Anuradhapura" into segments */
export function routeSegments(title: string) {
  return title
    .split(/→|->|·>/g)
    .map((part) => part.trim())
    .filter(Boolean);
}

export const PAGE_ONE_CAPACITY = 7;
export const PAGE_CAPACITY = 9;

export function paginate<T>(items: T[]): T[][] {
  if (items.length === 0) return [[]];
  const pages: T[][] = [];
  let rest = items.slice();
  pages.push(rest.slice(0, PAGE_ONE_CAPACITY));
  rest = rest.slice(PAGE_ONE_CAPACITY);
  while (rest.length > 0) {
    pages.push(rest.slice(0, PAGE_CAPACITY));
    rest = rest.slice(PAGE_CAPACITY);
  }
  return pages;
}

/** A saved, reusable day template. `id` is the cloud row id. */
export type DayTemplate = Omit<Day, "id" | "dayNumber"> & { id: string; sortOrder: number };

/** Suggested tour names offered in the Tour Name field. */
export const TOUR_NAME_SUGGESTIONS: string[] = [
  "Classic Sri Lanka Tour",
  "Highlights of Sri Lanka",
  "Sri Lanka Cultural Triangle Tour",
  "Sri Lanka Wildlife & Safari Tour",
  "Sri Lanka Beach & Culture Tour",
  "Hill Country & Tea Trails Tour",
  "Ancient Cities & Temples Tour",
  "Honeymoon in Sri Lanka",
  "Family Holiday in Sri Lanka",
  "Ramayana Trail Tour",
  "Buddhist Pilgrimage Tour",
  "Ayurveda & Wellness Retreat",
  "East Coast Beach Escape",
  "South Coast Explorer",
  "Sri Lanka Round Tour",
  "Luxury Sri Lanka Escape",
  "Adventure & Trekking Tour",
  "Bird Watching Tour",
  "Photography Tour of Sri Lanka",
  "Short Stopover Tour",
];

export const DAY_LIBRARY: Omit<Day, "id" | "dayNumber">[] = [
  {
    title: "Arrival → Dambulla Cave Temple → Sigiriya",
    description:
      "Warm welcome at CMB airport on arrival. Begin the journey into Sri Lanka's cultural heartland, stopping en route to explore the world-renowned Dambulla Cave Temple (a UNESCO World Heritage site). Check into your resort in Sigiriya for a restful evening surrounded by nature.",
    overnight: "Sigiriya",
  },
  {
    title: "Sigiriya Lion Rock Fortress Climb & Herbal Massage",
    description:
      "In the afternoon, climb the legendary Sigiriya Lion Rock Fortress, marveling at the ancient frescoes, mirror wall and breathtaking panoramic views from the summit. In the evening, rejuvenate with a traditional Sri Lankan Ayurvedic herbal massage.",
    overnight: "Sigiriya",
  },
  {
    title: "Transfer to Kandy → Gem Museum & Cultural Dance Show",
    description:
      "Scenic morning drive to the historic hill capital of Kandy. In the afternoon, visit an artisanal Gem Museum & Lapidary to discover Ceylon sapphires, followed by a vibrant Kandyan Cultural Dance & Fire-walking Performance in the evening.",
    overnight: "Kandy",
  },
  {
    title: "Nanu Oya to Ella Iconic Scenic Train Ride",
    description:
      "Transfer to Nanu Oya railway station to board the world's most scenic hill country train journey. Glide past rolling emerald tea valleys, misty mountain passes and waterfalls before arriving at the mountain village of Ella.",
    overnight: "Ella",
  },
  {
    title: "Yala National Park Leopard Safari",
    description:
      "Early morning 4x4 open-jeep safari in Yala National Park, home to the highest density of leopards in the world, along with elephants, sloth bears, crocodiles and prolific birdlife. Afternoon at leisure by the pool.",
    overnight: "Yala",
  },
  {
    title: "Galle Fort, Madu River Safari → Departure",
    description:
      "Explore the Dutch-built Galle Fort ramparts, boutique galleries and colonial streets. Enjoy a Madu River boat safari through mangrove islands before your farewell transfer to Bandaranaike International Airport.",
    overnight: "Departure",
  },
];

export function sampleItinerary(): Itinerary {
  const days: Day[] = [
    {
      title: "Arrival → Wilpattu → Anuradhapura",
      description:
        "Warm welcome at CMB airport on arrival of flight EY-394 (03:00). Transfer to Wilpattu National Park for a morning jeep safari in Sri Lanka's largest national park, home to leopards, sloth bears and abundant birdlife. Continue to Anuradhapura for an overnight stay.",
      overnight: "Anuradhapura",
    },
    {
      title: "Anuradhapura Heritage City",
      description:
        "Guided tour of the sacred city of Anuradhapura, one of Sri Lanka's largest UNESCO World Heritage sites, featuring ancient stupas, monasteries, royal palaces and the revered Sri Maha Bodhi tree.",
      overnight: "Anuradhapura",
    },
    {
      title: "Mihintale & Kanniya Hot Springs → Trincomalee",
      description:
        "Transfer to Trincomalee on the east coast. En route, visit Mihintale — the cradle of Buddhism in Sri Lanka — and the seven Kanniya Hot Springs. Overnight stay in Trincomalee.",
      overnight: "Trincomalee",
    },
    {
      title: "Nilaveli, Pigeon Island & Koneswaram Temple",
      description:
        "Relax on the pristine Nilaveli beach and enjoy a boat trip to Pigeon Island for snorkelling among coral reefs. Afternoon visit to the clifftop Koneswaram Temple overlooking the Indian Ocean. Overnight in Trincomalee.",
      overnight: "Trincomalee",
    },
    {
      title: "Minneriya Safari → Sigiriya",
      description:
        "Transfer to the cultural triangle. Late-afternoon jeep safari in Minneriya National Park, famed for \u201cThe Gathering\u201d of wild elephants. Overnight stay in Sigiriya.",
      overnight: "Sigiriya",
    },
    {
      title: "Sigiriya Lion Rock, Hiriwadunna Village & Ayurveda",
      description:
        "Early climb of the iconic Sigiriya Lion Rock fortress. Afternoon village experience at Hiriwadunna with a bullock-cart ride, catamaran trip and traditional lunch. Evening Ayurvedic herbal massage.",
      overnight: "Sigiriya",
    },
    {
      title: "Polonnaruwa Ancient City → Kandy",
      description:
        "Cycle through the ruins of the medieval capital Polonnaruwa before continuing to the hill capital of Kandy, stopping at the Matale Spice Garden en route.",
      overnight: "Kandy",
    },
    {
      title: "Temple of the Tooth Relic & Kandy City Tour",
      description:
        "Morning visit to the sacred Temple of the Tooth Relic (Sri Dalada Maligawa). Afternoon at the Royal Botanical Gardens of Peradeniya, followed by a Kandyan cultural dance performance.",
      overnight: "Kandy",
    },
    {
      title: "Kandy → Nuwara Eliya Tea Country",
      description:
        "Climb into the misty central highlands towards \u201cLittle England\u201d, visiting Ramboda Falls and an operational Ceylon tea factory and plantation. Evening stroll around Gregory Lake.",
      overnight: "Nuwara Eliya",
    },
    {
      title: "Nanu Oya → Ella Scenic Train Ride",
      description:
        "Board the world's most scenic hill country train journey, gliding past emerald tea valleys, mountain passes and waterfalls before arriving at the mountain village of Ella.",
      overnight: "Ella",
    },
    {
      title: "Nine Arch Bridge & Little Adam's Peak",
      description:
        "Morning walk through the jungle to the iconic Nine Arch Bridge. Afternoon gentle hike up Little Adam's Peak for 360-degree panoramic vistas over Ella Gap. Evening at leisure in Ella town.",
      overnight: "Ella",
    },
    {
      title: "Ella → Yala National Park",
      description:
        "Descend from the hills to the southern dry-zone plains, visiting Ravana Falls en route. Afternoon leopard safari in Yala National Park.",
      overnight: "Yala",
    },
    {
      title: "Yala → Mirissa Whale Watching Coast",
      description:
        "Transfer along the southern coast to Mirissa, stopping at Weligama's stilt fishermen. Afternoon at leisure on the beach.",
      overnight: "Mirissa",
    },
    {
      title: "Galle Fort & Madu River Safari",
      description:
        "Explore the Dutch-built Galle Fort ramparts, boutique galleries and colonial streets. Afternoon Madu River boat safari through mangrove islands and a cinnamon plantation visit.",
      overnight: "Bentota",
    },
    {
      title: "Bentota Beach Leisure",
      description:
        "A full day at leisure on Bentota's golden beach with optional water sports, a turtle hatchery visit or an Ayurvedic spa session.",
      overnight: "Bentota",
    },
    {
      title: "Colombo City Tour & Shopping",
      description:
        "Transfer to Colombo for a panoramic city tour taking in Galle Face Green, the Gangaramaya Temple, Independence Square and the colonial Fort district, with time for shopping.",
      overnight: "Colombo",
    },
    {
      title: "Departure → CMB Airport",
      description:
        "Breakfast at the hotel and time at leisure until your farewell transfer to Bandaranaike International Airport for your onward flight.",
      overnight: "Departure",
    },
  ].map((d, i) => ({ ...d, id: uid(), dayNumber: i + 1 }));

  return {
    id: uid(),
    tourName: "Grand Sri Lanka Discovery",
    reference: "ETC-2605X1",
    subtitle:
      "A curated seventeen-day journey through the island's heritage cities, wildlife parks, hill country and southern beaches.",
    clientName: "Mrs. Laja & Family",
    pax: "02 Adults + 02 Children",
    startDate: "2026-08-05",
    endDate: "2026-08-21",
    arrival: "EY-394 · CMB · 03:00",
    departure: "To be advised",
    days,
    invoice: {
      ...defaultInvoice("ETC-2605X1"),
      billTo: "Mrs. Laja & Family",
      billToAddress: "14 Elmswood Avenue\nLondon, W5 3JQ\nUnited Kingdom",
      issueDate: "2026-05-12",
      dueDate: "2026-07-15",
      depositPaid: 1000,
    },
    updatedAt: Date.now(),
  };
}

export function emptyItinerary(): Itinerary {
  const reference = generateReference("");
  return {
    id: uid(),
    tourName: "New Tour Itinerary",
    reference,
    subtitle: "",
    clientName: "",
    pax: "02 Adults",
    startDate: "",
    endDate: "",
    arrival: "To be advised",
    departure: "To be advised",
    days: [{ id: uid(), dayNumber: 1, title: "Arrival → Colombo", description: "", overnight: "Colombo" }],
    invoice: defaultInvoice(reference),
    updatedAt: Date.now(),
  };
}

/* ============================== Invoice ============================== */

export type InvoiceLine = {
  id: string;
  description: string;
  note: string;
  qty: number;
  unitPrice: number;
};

export type Invoice = {
  number: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  status: string;
  billTo: string;
  billToAddress: string;
  lines: InvoiceLine[];
  discount: number;
  taxRate: number;
  depositPaid: number;
  terms: string;
  thanksNote: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swift: string;
};

export function defaultInvoice(reference = "ETC-0000X1"): Invoice {
  return {
    number: `INV-${reference}`,
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    currency: "USD",
    status: "Proforma",
    billTo: "",
    billToAddress: "",
    lines: [
      {
        id: uid(),
        description: "",
        note: "",
        qty: 1,
        unitPrice: 0,
      },
    ],

    discount: 0,
    taxRate: 0,
    depositPaid: 0,
    terms:
      "A 30% non-refundable deposit is required to confirm this reservation. The remaining balance is payable 21 days prior to arrival. All bank charges are borne by the remitter. Rates are quoted per the itinerary attached and are valid for 14 days from the issue date.",
    thanksNote:
      "Thank you for travelling with Explore Trails. Please quote invoice {invoice} with your remittance so we can confirm your reservation without delay.",
    bankName: "Commercial Bank of Ceylon PLC",
    accountName: "Explore Trails Ceylon Tours",
    accountNumber: "8001 4477 2190",
    swift: "CCEYLKLX",
  };
}

export function invoiceTotals(invoice: Invoice) {
  const subtotal = invoice.lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  const discount = Math.min(invoice.discount || 0, subtotal);
  const taxed = subtotal - discount;
  const tax = (taxed * (invoice.taxRate || 0)) / 100;
  const total = taxed + tax;
  const paid = invoice.depositPaid || 0;
  return { subtotal, discount, tax, total, paid, balance: total - paid };
}

export function money(amount: number, currency: string) {
  const value = (Math.round(amount * 100) / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${value}`;
}

/** e.g. "05 August 2026" */
export function longDate(value: string) {
  const d = parseDate(value);
  if (!d) return "To be advised";
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Backfills fields added after an itinerary was first saved. */
export function normalizeItinerary(itinerary: Itinerary): Itinerary {
  const base = defaultInvoice(itinerary.reference);
  const stored = itinerary.invoice;
  return {
    ...itinerary,
    invoice: stored
      ? { ...base, ...stored, lines: stored.lines?.length ? stored.lines : base.lines }
      : { ...base, billTo: itinerary.clientName },
  };
}

/* ---------------------- Invoice pagination ---------------------- */

/** Vertical space (mm) available for the line-item table, by page. */
const INV_FREE_PAGE_ONE = 168;
const INV_FREE_PAGE = 225;
/** Space (mm) taken by totals + terms + bank + signature. */
const INV_SUMMARY_H = 80;
const INV_TABLE_HEAD_H = 10;

function lineHeight(line: InvoiceLine): number {
  return line.note ? 15 : 9;
}

export type InvoicePage = { lines: InvoiceLine[]; startIndex: number };

/**
 * Splits invoice line items across A4 pages, guaranteeing the summary block
 * (totals, terms, bank, signature) always has room on the final page.
 */
export function paginateInvoice(lines: InvoiceLine[]): InvoicePage[] {
  const pages: InvoicePage[] = [];
  let index = 0;
  const rest = lines.slice();

  while (rest.length > 0 || pages.length === 0) {
    const free =
      (pages.length === 0 ? INV_FREE_PAGE_ONE : INV_FREE_PAGE) - INV_TABLE_HEAD_H;
    const take: InvoiceLine[] = [];
    let used = 0;
    while (rest.length > 0 && used + lineHeight(rest[0]!) <= free) {
      used += lineHeight(rest[0]!);
      take.push(rest.shift()!);
    }
    if (take.length === 0 && rest.length > 0) {
      used += lineHeight(rest[0]!);
      take.push(rest.shift()!);
    }
    pages.push({ lines: take, startIndex: index });
    index += take.length;

    if (rest.length === 0) {
      if (used > free - INV_SUMMARY_H) {
        pages.push({ lines: [], startIndex: index });
      }
      break;
    }
  }

  return pages;
}

/**
 * Maps an AI/hand-authored JSON payload onto the builder fields.
 * Unknown or missing keys are simply skipped so partial files still work.
 */
export function itineraryFromImport(raw: Record<string, unknown>): Partial<Itinerary> {
  const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
  const patch: Partial<Itinerary> = {};
  const map: Array<[keyof Itinerary, unknown]> = [
    ["reference", raw["reference"]],
    ["tourName", raw["title"] ?? raw["tourName"]],
    ["subtitle", raw["description"] ?? raw["subtitle"]],
    ["pax", raw["pax"]],
    ["clientName", raw["clientName"]],
    ["arrival", raw["arrival"]],
    ["departure", raw["departure"]],
    ["startDate", raw["startDate"]],
    ["endDate", raw["endDate"]],
  ];
  for (const [key, value] of map) {
    const text = str(value);
    if (text) (patch as Record<string, unknown>)[key] = text;
  }

  const days = raw["days"];
  if (Array.isArray(days)) {
    patch.days = days.map((entry, index) => {
      const day = (entry ?? {}) as Record<string, unknown>;
      return {
        id: uid(),
        dayNumber: Number(day["dayNumber"]) || index + 1,
        title: str(day["title"]) || `Day ${index + 1}`,
        description: str(day["description"]),
        overnight: str(day["overnightLocation"] ?? day["overnight"]),
      } satisfies Day;
    });
  }

  patch.updatedAt = Date.now();
  return patch;
}
