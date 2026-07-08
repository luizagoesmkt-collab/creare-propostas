import {
  CATEGORIES,
  CATEGORY_LABELS,
  MOMENTS,
  MOMENT_LABELS,
  REGIONS,
  REGION_LABELS,
} from "@/lib/constants";
import type { EstablishmentCategory, Moment, Region } from "@/lib/types";
import { listRanked } from "@/domains/establishments/queries";
import { FilterChips } from "@/domains/establishments/components/FilterChips";
import { RankingRow } from "@/domains/ranking/components/RankingRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorText } from "@/components/ui/Field";

export const dynamic = "force-dynamic";

interface HomeSearchParams {
  categoria?: string;
  regiao?: string;
  momento?: string;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const params = await searchParams;

  const category = CATEGORIES.find((c) => c === params.categoria) as
    | EstablishmentCategory
    | undefined;
  const region = REGIONS.find((r) => r === params.regiao) as Region | undefined;
  const moment = MOMENTS.find((m) => m === params.momento) as
    | Moment
    | undefined;

  const { data: ranked, error } = await listRanked({ category, region, moment });

  const currentParams = {
    categoria: params.categoria,
    regiao: params.regiao,
    momento: params.momento,
  };

  return (
    <main>
      <header className="px-4 pb-2 pt-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sea-glow">
          Porto Seguro e região
        </p>
        <h1 className="text-2xl font-black text-sand">Partiu Bahia</h1>
        <p className="text-sm text-sand-dim">
          O ranking vivo dos melhores lugares, feito por quem foi de verdade.
        </p>
      </header>

      <div className="space-y-1 py-2">
        <FilterChips
          basePath="/"
          param="categoria"
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
          current={params.categoria}
          currentParams={currentParams}
        />
        <FilterChips
          basePath="/"
          param="regiao"
          options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))}
          current={params.regiao}
          currentParams={currentParams}
        />
        <FilterChips
          basePath="/"
          param="momento"
          options={MOMENTS.map((m) => ({ value: m, label: MOMENT_LABELS[m] }))}
          current={params.momento}
          currentParams={currentParams}
        />
      </div>

      <section className="space-y-2.5 px-4 py-3">
        {error && <ErrorText>{error}</ErrorText>}

        {!error && ranked.length === 0 && (
          <EmptyState
            title="Nada por aqui ainda"
            description="Nenhum lugar encontrado com esses filtros. Tente ampliar a busca."
          />
        )}

        {ranked.map((e, index) => (
          <RankingRow key={e.id} e={e} position={index + 1} />
        ))}
      </section>
    </main>
  );
}
