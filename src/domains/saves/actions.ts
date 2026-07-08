"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function toggleSave(
  establishmentId: string,
  slug: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para salvar lugares." };

  const { data: existing } = await supabase
    .from("saves")
    .select("establishment_id")
    .eq("tourist_id", user.id)
    .eq("establishment_id", establishmentId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("saves")
      .delete()
      .eq("tourist_id", user.id)
      .eq("establishment_id", establishmentId);
    if (error) return { ok: false, error: "Não foi possível remover dos salvos." };
  } else {
    const { error } = await supabase
      .from("saves")
      .insert({ tourist_id: user.id, establishment_id: establishmentId });
    if (error) return { ok: false, error: "Não foi possível salvar agora." };

    // Alimenta o painel do estabelecimento (metrica de salvamentos).
    await supabase
      .from("analytics_events")
      .insert({ establishment_id: establishmentId, event_type: "save", user_id: user.id });
  }

  revalidatePath(`/e/${slug}`);
  revalidatePath("/salvos");
  return { ok: true };
}

export async function isSaved(establishmentId: string): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data } = await supabase
    .from("saves")
    .select("establishment_id")
    .eq("tourist_id", user.id)
    .eq("establishment_id", establishmentId)
    .maybeSingle();

  return Boolean(data);
}
