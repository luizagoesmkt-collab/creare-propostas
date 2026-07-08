import type { EstablishmentCategory, Moment, Region } from "@/lib/types";

export const CATEGORY_LABELS: Record<EstablishmentCategory, string> = {
  restaurante: "Restaurantes",
  bar: "Bares",
  beach_club: "Beach clubs",
  balada: "Baladas",
  cafe: "Cafés",
  passeio: "Passeios",
  loja: "Lojas",
};

export const CATEGORY_LABELS_SINGULAR: Record<EstablishmentCategory, string> = {
  restaurante: "Restaurante",
  bar: "Bar",
  beach_club: "Beach club",
  balada: "Balada",
  cafe: "Café",
  passeio: "Passeio",
  loja: "Loja",
};

export const REGION_LABELS: Record<Region, string> = {
  centro: "Centro",
  orla_norte: "Orla Norte",
  taperapuan: "Taperapuã",
  arraial_dajuda: "Arraial d'Ajuda",
  trancoso: "Trancoso",
  caraiva: "Caraíva",
  coroa_vermelha: "Coroa Vermelha",
  cabralia: "Santa Cruz Cabrália",
};

export const MOMENT_LABELS: Record<Moment, string> = {
  cafe_da_manha: "Café da manhã",
  por_do_sol: "Pôr do sol",
  balada: "Balada",
  familia: "Família com criança",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as EstablishmentCategory[];
export const REGIONS = Object.keys(REGION_LABELS) as Region[];
export const MOMENTS = Object.keys(MOMENT_LABELS) as Moment[];

export const WEEKDAYS: { key: string; label: string }[] = [
  { key: "seg", label: "Segunda" },
  { key: "ter", label: "Terça" },
  { key: "qua", label: "Quarta" },
  { key: "qui", label: "Quinta" },
  { key: "sex", label: "Sexta" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
];

export const PERIOD_LABELS: Record<"manha" | "tarde" | "noite", string> = {
  manha: "Manhã",
  tarde: "Tarde",
  noite: "Noite",
};

export function priceLabel(level: number | null): string {
  if (!level) return "";
  return "$".repeat(Math.min(level, 4));
}
