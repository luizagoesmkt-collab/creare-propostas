import type Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORIES, MOMENTS, REGIONS } from "@/lib/constants";
import { hoursTodayText, openStatusNow } from "@/lib/hours";
import type {
  ConciergeCard,
  EstablishmentCategory,
  ItineraryPeriod,
  Moment,
  RankedEstablishment,
  Region,
} from "@/lib/types";

/**
 * Ferramentas do concierge. Cada uma executa uma query REAL no Supabase,
 * sempre filtrando por estabelecimentos ativos. O modelo so redige a resposta
 * depois de receber estes dados: e o grounding que impede alucinacao.
 *
 * REGRA INEGOCIAVEL: nada aqui le sponsored_placements nem o campo plan para
 * ordenar resultados. A ordenacao vem de ranking_scores (avaliacoes reais).
 * Patrocinio e premium vivem em outra parte da interface, sinalizados.
 */

export const conciergeTools: Anthropic.Tool[] = [
  {
    name: "buscar_estabelecimentos",
    description:
      "Busca estabelecimentos reais, ativos e cadastrados no guia, ordenados pela nota real dos turistas. Use sempre que precisar recomendar um lugar. Filtre por categoria, região, momento, faixa de preço e, quando a pergunta for sobre agora, use aberto_agora.",
    input_schema: {
      type: "object",
      properties: {
        categoria: {
          type: "string",
          enum: CATEGORIES,
          description: "Categoria do lugar",
        },
        regiao: {
          type: "string",
          enum: REGIONS,
          description: "Bairro ou praia",
        },
        momento: {
          type: "string",
          enum: MOMENTS,
          description:
            "Momento de consumo: cafe_da_manha, por_do_sol, balada ou familia",
        },
        faixa_preco_max: {
          type: "integer",
          minimum: 1,
          maximum: 4,
          description: "Preço máximo aceitável, de 1 (econômico) a 4 (premium)",
        },
        aberto_agora: {
          type: "boolean",
          description:
            "true quando o usuário quer ir agora: filtra lugares abertos neste horário",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "detalhes_estabelecimento",
    description:
      "Retorna os detalhes completos de um estabelecimento pelo id retornado pela busca: descrição, dicas da casa, horários e trechos de avaliações reais.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "id do estabelecimento" },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "melhores_avaliados",
    description:
      "Lista os estabelecimentos mais bem avaliados pelos turistas, opcionalmente por categoria e região. Use para perguntas como qual o melhor restaurante da região.",
    input_schema: {
      type: "object",
      properties: {
        categoria: { type: "string", enum: CATEGORIES },
        regiao: { type: "string", enum: REGIONS },
        limite: { type: "integer", minimum: 1, maximum: 10 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "montar_roteiro",
    description:
      "Cria um roteiro salvo na conta do usuário com estabelecimentos reais retornados pelas buscas desta conversa. Use apenas quando o usuário aceitar a oferta de montar um roteiro. Nunca invente ids.",
    input_schema: {
      type: "object",
      properties: {
        titulo: { type: "string", description: "Nome curto do roteiro" },
        itens: {
          type: "array",
          items: {
            type: "object",
            properties: {
              establishment_id: { type: "string" },
              periodo: { type: "string", enum: ["manha", "tarde", "noite"] },
            },
            required: ["establishment_id", "periodo"],
            additionalProperties: false,
          },
        },
      },
      required: ["titulo", "itens"],
      additionalProperties: false,
    },
  },
];

interface SearchInput {
  categoria?: EstablishmentCategory;
  regiao?: Region;
  momento?: Moment;
  faixa_preco_max?: number;
  aberto_agora?: boolean;
}

function toCard(e: RankedEstablishment): ConciergeCard {
  return {
    id: e.id,
    slug: e.slug,
    name: e.name,
    category: e.category,
    region: e.region,
    cover_url: e.cover_url,
    rating_avg: Number(e.ranking_scores?.rating_avg ?? 0),
    review_count: e.ranking_scores?.review_count ?? 0,
    lat: e.lat,
    lng: e.lng,
    address: e.address,
  };
}

function summarize(e: RankedEstablishment) {
  const status = openStatusNow(e.opening_hours);
  return {
    id: e.id,
    slug: e.slug,
    nome: e.name,
    categoria: e.category,
    regiao: e.region,
    descricao: e.description.slice(0, 200),
    faixa_preco: e.price_level,
    momentos: e.moments,
    nota_media: Number(e.ranking_scores?.rating_avg ?? 0),
    qtd_avaliacoes: e.ranking_scores?.review_count ?? 0,
    aberto_agora: status,
    horario_hoje: hoursTodayText(e.opening_hours),
  };
}

export class ConciergeToolExecutor {
  /** Estabelecimentos reais vistos nas consultas: unica fonte dos cartoes. */
  readonly seen = new Map<string, ConciergeCard>();
  createdItinerary: { id: string; name: string } | null = null;

  constructor(
    private supabase: SupabaseClient,
    private userId: string,
    private isTourist: boolean,
  ) {}

  async execute(name: string, input: unknown): Promise<string> {
    switch (name) {
      case "buscar_estabelecimentos":
        return this.search(input as SearchInput);
      case "detalhes_estabelecimento":
        return this.details(input as { id: string });
      case "melhores_avaliados": {
        const args = input as SearchInput & { limite?: number };
        return this.search({ ...args }, args.limite ?? 5);
      }
      case "montar_roteiro":
        return this.buildItinerary(
          input as {
            titulo: string;
            itens: { establishment_id: string; periodo: ItineraryPeriod }[];
          },
        );
      default:
        return JSON.stringify({ erro: `Ferramenta desconhecida: ${name}` });
    }
  }

  private async fetchActive(
    filters: SearchInput,
  ): Promise<RankedEstablishment[]> {
    let query = this.supabase
      .from("establishments")
      .select("*, ranking_scores(*)")
      .eq("is_active", true);

    if (filters.categoria) query = query.eq("category", filters.categoria);
    if (filters.regiao) query = query.eq("region", filters.regiao);
    if (filters.momento) query = query.contains("moments", [filters.momento]);
    if (filters.faixa_preco_max) {
      query = query.lte("price_level", filters.faixa_preco_max);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data as RankedEstablishment[]).sort(
      (a, b) => (b.ranking_scores?.score ?? 0) - (a.ranking_scores?.score ?? 0),
    );
  }

  private async search(filters: SearchInput, limit = 6): Promise<string> {
    let results = await this.fetchActive(filters);

    if (filters.aberto_agora) {
      // Fechado sai da lista; "unknown" fica, com aviso para confirmar horario.
      results = results.filter(
        (e) => openStatusNow(e.opening_hours) !== "closed",
      );
    }

    results = results.slice(0, limit);
    for (const e of results) this.seen.set(e.id, toCard(e));

    if (results.length === 0) {
      return JSON.stringify({
        resultados: [],
        aviso:
          "Nenhum estabelecimento ativo encontrado com esses filtros. Diga isso com honestidade e ofereça a alternativa mais próxima (outra categoria, outra região ou outro horário). Não invente lugares.",
      });
    }

    return JSON.stringify({ resultados: results.map(summarize) });
  }

  private async details(input: { id: string }): Promise<string> {
    const { data, error } = await this.supabase
      .from("establishments")
      .select("*, ranking_scores(*), tips(*)")
      .eq("id", input.id)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return JSON.stringify({
        erro: "Estabelecimento não encontrado ou inativo. Não o recomende.",
      });
    }

    const e = data as RankedEstablishment & {
      tips: { title: string; body: string }[];
    };
    this.seen.set(e.id, toCard(e));

    const { data: reviews } = await this.supabase
      .from("reviews")
      .select("rating, body")
      .eq("establishment_id", e.id)
      .order("created_at", { ascending: false })
      .limit(3);

    return JSON.stringify({
      ...summarize(e),
      descricao_completa: e.description,
      endereco: e.address,
      whatsapp: e.whatsapp,
      horarios: e.opening_hours,
      dicas_da_casa: e.tips.map((t) => ({ titulo: t.title, dica: t.body })),
      avaliacoes_recentes: (reviews ?? []).map((r) => ({
        nota: r.rating,
        trecho: String(r.body).slice(0, 160),
      })),
    });
  }

  private async buildItinerary(input: {
    titulo: string;
    itens: { establishment_id: string; periodo: ItineraryPeriod }[];
  }): Promise<string> {
    if (!this.isTourist) {
      return JSON.stringify({
        erro: "Apenas contas de turista têm roteiros. Explique isso ao usuário.",
      });
    }

    // Guardrail: so entram no roteiro ids que vieram de consultas reais.
    const validItems = input.itens.filter((item) =>
      this.seen.has(item.establishment_id),
    );
    if (validItems.length === 0) {
      return JSON.stringify({
        erro: "Nenhum id válido: use apenas ids retornados pelas buscas desta conversa.",
      });
    }

    const { data: itinerary, error } = await this.supabase
      .from("itineraries")
      .insert({ tourist_id: this.userId, name: input.titulo.slice(0, 80) })
      .select()
      .single();
    if (error || !itinerary) {
      return JSON.stringify({ erro: "Não foi possível criar o roteiro agora." });
    }

    const { error: itemsError } = await this.supabase
      .from("itinerary_items")
      .insert(
        validItems.map((item, index) => ({
          itinerary_id: itinerary.id,
          establishment_id: item.establishment_id,
          period: item.periodo,
          position: index,
        })),
      );
    if (itemsError) {
      return JSON.stringify({ erro: "O roteiro foi criado mas os itens falharam." });
    }

    // Dado de intencao agregado para o painel dos estabelecimentos.
    await this.supabase.from("analytics_events").insert(
      validItems.map((item) => ({
        establishment_id: item.establishment_id,
        event_type: "itinerary_add",
        user_id: this.userId,
      })),
    );

    this.createdItinerary = { id: itinerary.id, name: itinerary.name };
    return JSON.stringify({
      ok: true,
      roteiro: { id: itinerary.id, titulo: itinerary.name, itens: validItems.length },
      instrucao: "Confirme ao usuário que o roteiro foi salvo em Roteiro no app.",
    });
  }
}
