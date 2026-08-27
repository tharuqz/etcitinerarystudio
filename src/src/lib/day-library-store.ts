import { supabase } from "@/integrations/supabase/client";
import { DAY_LIBRARY, type Day, type DayTemplate } from "@/lib/itinerary";

/**
 * Cloud persistence for the reusable Day Library. Each template is one row in
 * `day_library`, owned by the signed-in user (enforced by row level security).
 */

type Row = {
  id: string;
  title: string;
  description: string;
  overnight: string;
  sort_order: number;
};

const rowToTemplate = (row: Row): DayTemplate => ({
  id: row.id,
  title: row.title,
  description: row.description,
  overnight: row.overnight,
  sortOrder: row.sort_order,
});

const SELECT = "id, title, description, overnight, sort_order";

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const id = data.user?.id;
  if (!id) throw new Error("Not signed in");
  return id;
}

/**
 * Load the user's library. On the very first load it seeds the built-in
 * Sri Lanka day templates so there is something to pick from straight away.
 */
let inFlight: Promise<DayTemplate[]> | null = null;

export function fetchDayLibrary(): Promise<DayTemplate[]> {
  // Share one request across concurrent callers so first-load seeding can never
  // run twice and duplicate every built-in template.
  if (!inFlight) {
    inFlight = loadDayLibrary().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

async function loadDayLibrary(): Promise<DayTemplate[]> {
  const { data, error } = await supabase
    .from("day_library")
    .select(SELECT)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;

  const rows = (data ?? []) as Row[];
  if (rows.length > 0) return rows.map(rowToTemplate);

  const userId = await currentUserId();
  const { data: seeded, error: seedError } = await supabase
    .from("day_library")
    .insert(
      DAY_LIBRARY.map((entry, index) => ({
        user_id: userId,
        title: entry.title,
        description: entry.description,
        overnight: entry.overnight,
        sort_order: index,
      })),
    )
    .select(SELECT);
  if (seedError) throw seedError;
  return ((seeded ?? []) as Row[]).map(rowToTemplate);
}

export async function createDayTemplate(
  seed: Omit<Day, "id" | "dayNumber">,
  sortOrder: number,
): Promise<DayTemplate> {
  const userId = await currentUserId();
  const { data, error } = await supabase
    .from("day_library")
    .insert({
      user_id: userId,
      title: seed.title,
      description: seed.description,
      overnight: seed.overnight,
      sort_order: sortOrder,
    })
    .select(SELECT)
    .single();
  if (error) throw error;
  return rowToTemplate(data as Row);
}

export async function saveDayTemplate(template: DayTemplate): Promise<void> {
  const { error } = await supabase
    .from("day_library")
    .update({
      title: template.title,
      description: template.description,
      overnight: template.overnight,
      sort_order: template.sortOrder,
    })
    .eq("id", template.id);
  if (error) throw error;
}

export async function deleteDayTemplate(id: string): Promise<void> {
  const { error } = await supabase.from("day_library").delete().eq("id", id);
  if (error) throw error;
}
