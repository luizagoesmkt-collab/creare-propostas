import { createClient } from "@/lib/supabase/server";
import type {
  Establishment,
  EstablishmentCategory,
  Media,
  Moment,
  RankedEstablishment,
  Region,
  Tip,
} from "@/lib/types";

export interface DiscoveryFilters {
  category?: EstablishmentCategory;
  region?: Region;
  moment?: Moment;
}

/**
 * Lista de descoberta ordenada pelo score calculado pelo sistema.
 * A ordenacao vem de ranking_scores, que nenhum owner consegue escrever.
 */
export async function listRanked(
  filters: DiscoveryFilters,
): Promise<{ data: RankedEstablishment[]; error: string | null }> {
  const supabase = await createClient();

  let query = supabase
    .from("establishments")
    .select("*, ranking_scores(*)")
    .eq("is_active", true);

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.region) query = query.eq("region", filters.region);
  if (filters.moment) query = query.contains("moments", [filters.moment]);

  const { data, error } = await query;

  if (error) {
    return { data: [], error: "Não foi possível carregar os lugares agora." };
  }

  const ranked = (data as RankedEstablishment[]).sort(
    (a, b) => (b.ranking_scores?.score ?? 0) - (a.ranking_scores?.score ?? 0),
  );

  return { data: ranked, error: null };
}

export interface EstablishmentProfile extends RankedEstablishment {
  media: Media[];
  tips: Tip[];
}

export async function getBySlug(
  slug: string,
): Promise<EstablishmentProfile | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("establishments")
    .select("*, ranking_scores(*), media(*), tips(*)")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) return null;

  const profile = data as EstablishmentProfile;
  profile.media.sort((a, b) => a.position - b.position);
  profile.tips.sort((a, b) => a.position - b.position);
  return profile;
}

/** Estabelecimento do owner logado (MVP: um por conta). */
export async function getMine(): Promise<Establishment | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("establishments")
    .select("*")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  return (data as Establishment) ?? null;
}
