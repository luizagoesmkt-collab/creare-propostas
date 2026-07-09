"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, ItineraryPeriod } from "@/lib/types";

const PERIODS: ItineraryPeriod[] = ["manha", "tarde", "noite"];

export async function createItinerary(
  formData: FormData,
): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim() || "Meu roteiro";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para criar roteiros." };

  const { error } = await supabase
    .from("itineraries")
    .insert({ tourist_id: user.id, name: name.slice(0, 80) });

  if (error) return { ok: false, error: "Não foi possível criar o roteiro." };

  revalidatePath("/roteiro");
  return { ok: true };
}

export async function deleteItinerary(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("itineraries").delete().eq("id", id);
  if (error) return { ok: false, error: "Não foi possível excluir o roteiro." };
  revalidatePath("/roteiro");
  return { ok: true };
}

export async function addToItinerary(
  itineraryId: string,
  establishmentId: string,
  period: ItineraryPeriod,
): Promise<ActionResult> {
  if (!PERIODS.includes(period)) {
    return { ok: false, error: "Escolha manhã, tarde ou noite." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };

  const { count } = await supabase
    .from("itinerary_items")
    .select("*", { count: "exact", head: true })
    .eq("itinerary_id", itineraryId);

  const { error } = await supabase.from("itinerary_items").insert({
    itinerary_id: itineraryId,
    establishment_id: establishmentId,
    period,
    position: count ?? 0,
  });

  if (error) {
    return { ok: false, error: "Não foi possível adicionar ao roteiro." };
  }

  // Dado de intencao para o painel do estabelecimento (apenas agregado).
  await supabase.from("analytics_events").insert({
    establishment_id: establishmentId,
    event_type: "itinerary_add",
    user_id: user.id,
  });

  revalidatePath("/roteiro");
  revalidatePath(`/roteiro/${itineraryId}`);
  return { ok: true };
}

export async function removeItineraryItem(
  itemId: string,
  itineraryId: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("itinerary_items")
    .delete()
    .eq("id", itemId);
  if (error) return { ok: false, error: "Não foi possível remover o item." };
  revalidatePath(`/roteiro/${itineraryId}`);
  return { ok: true };
}

/** Move o item uma posicao para cima ou para baixo dentro do periodo. */
export async function moveItineraryItem(
  itemId: string,
  itineraryId: string,
  direction: "up" | "down",
): Promise<ActionResult> {
  const supabase = await createClient();

  const { data: items } = await supabase
    .from("itinerary_items")
    .select("id, position, period")
    .eq("itinerary_id", itineraryId)
    .order("position");

  if (!items) return { ok: false, error: "Roteiro não encontrado." };

  const index = items.findIndex((item) => item.id === itemId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= items.length) return { ok: true };

  const a = items[index];
  const b = items[target];
  await supabase
    .from("itinerary_items")
    .update({ position: b.position })
    .eq("id", a.id);
  await supabase
    .from("itinerary_items")
    .update({ position: a.position })
    .eq("id", b.id);

  revalidatePath(`/roteiro/${itineraryId}`);
  return { ok: true };
}
