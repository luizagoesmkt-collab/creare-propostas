// Tipos do banco (espelham supabase/migrations). Sem codegen por enquanto:
// mantenha em sincronia com o SQL ao alterar o schema.

export type UserRole = "tourist" | "owner" | "admin";

export type EstablishmentCategory =
  | "restaurante"
  | "bar"
  | "beach_club"
  | "balada"
  | "cafe"
  | "passeio"
  | "loja";

export type Region =
  | "centro"
  | "orla_norte"
  | "taperapuan"
  | "arraial_dajuda"
  | "trancoso"
  | "caraiva"
  | "coroa_vermelha"
  | "cabralia";

export type Moment = "cafe_da_manha" | "por_do_sol" | "balada" | "familia";

export type MediaKind = "photo" | "video";

export type AnalyticsEventType = "view" | "save" | "route_request" | "share";

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Establishment {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  category: EstablishmentCategory;
  region: Region;
  description: string;
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  price_level: number | null;
  moments: Moment[];
  opening_hours: Record<string, string>;
  cover_url: string | null;
  is_active: boolean;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Media {
  id: string;
  establishment_id: string;
  kind: MediaKind;
  url: string;
  position: number;
  created_at: string;
}

export interface Tip {
  id: string;
  establishment_id: string;
  title: string;
  body: string;
  media_url: string | null;
  position: number;
  created_at: string;
}

export interface Review {
  id: string;
  establishment_id: string;
  author_id: string;
  rating: number;
  body: string;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewWithAuthor extends Review {
  profiles: Pick<Profile, "display_name" | "avatar_url"> | null;
}

export interface RankingScore {
  establishment_id: string;
  rating_avg: number;
  review_count: number;
  saves_count: number;
  score: number;
  rank_position: number | null;
  prev_rank_position: number | null;
  updated_at: string;
}

/** Estabelecimento com a reputacao calculada pelo sistema anexada. */
export interface RankedEstablishment extends Establishment {
  ranking_scores: RankingScore | null;
}

export interface DashboardMetrics {
  views: number;
  saves: number;
  routeRequests: number;
}

/** Retorno padrao de server actions: erro legivel para o usuario ou sucesso. */
export type ActionResult = { ok: true } | { ok: false; error: string };
