import { supabase } from "@/integrations/supabase/client";
import { emptyItinerary, normalizeItinerary, type Itinerary } from "@/lib/itinerary";

/**
 * Cloud persistence for itineraries. Each itinerary is one row in
 * `itineraries`, owned by the signed-in user (enforced by row level security).
 * The full builder payload lives in the `data` JSON column.
 */

type Row = {
  id: string;
  tour_name: string;
  reference: string;
  data: unknown;
  updated_at: string;
};

function rowToItinerary(row: Row): Itinerary {
  const data = (row.data ?? {}) as Partial<Itinerary>;
  return normalizeItinerary({
    ...emptyItinerary(),
    ...(data as Itinerary),
    id: row.id,
    tourName: data.tourName ?? row.tour_name,
    reference: data.reference ?? row.reference,
    updatedAt: new Date(row.updated_at).getTime(),
  });
}

export async function fetchItineraries(): Promise<Itinerary[]> {
  const { data, error } = await supabase
    .from("itineraries")
    .select("id, tour_name, reference, data, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(rowToItinerary);
}

export async function createItinerary(seed?: Itinerary): Promise<Itinerary> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("Not signed in");

  const base = seed ?? emptyItinerary();
  const { data, error } = await supabase
    .from("itineraries")
    .insert({
      user_id: userId,
      tour_name: base.tourName,
      reference: base.reference,
      data: JSON.parse(JSON.stringify(base)),
    })
    .select("id, tour_name, reference, data, updated_at")
    .single();
  if (error) throw error;
  return rowToItinerary(data as Row);
}

export async function saveItinerary(itinerary: Itinerary): Promise<void> {
  const { error } = await supabase
    .from("itineraries")
    .update({
      tour_name: itinerary.tourName,
      reference: itinerary.reference,
      data: JSON.parse(JSON.stringify(itinerary)),
    })
    .eq("id", itinerary.id);
  if (error) throw error;
}

export async function deleteItinerary(id: string): Promise<void> {
  const { error } = await supabase.from("itineraries").delete().eq("id", id);
  if (error) throw error;
}
