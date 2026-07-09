import { createClient } from "@/lib/supabase/server";
import type {
  RankedEstablishment,
  SponsoredPlacement,
  SponsoredSlot,
} from "@/lib/types";

export interface ActiveSponsored extends SponsoredPlacement {
  establishment: RankedEstablishment | null;
}

/**
 * Destaques patrocinados ativos para um slot da interface.
 *
 * Sistema deliberadamente separado: nao toca em ranking_scores, nao entra nas
 * ferramentas do concierge e o componente que o exibe e sempre rotulado
 * "Patrocinado". Escrita apenas por admin (RLS).
 */
export async function getActiveSponsored(
  slot: SponsoredSlot,
): Promise<ActiveSponsored[]> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("sponsored_placements")
    .select("*, establishment:establishments(*, ranking_scores(*))")
    .eq("slot", slot)
    .eq("is_active", true)
    .lte("starts_at", nowIso)
    .or(`ends_at.is.null,ends_at.gte.${nowIso}`)
    .limit(3);

  if (error) return [];

  return ((data ?? []) as unknown as ActiveSponsored[]).filter(
    (placement) =>
      placement.establishment !== null && placement.establishment.is_active,
  );
}
