import type { Metadata } from "next";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  REGIONS,
  REGION_LABELS,
} from "@/lib/constants";
import type { EstablishmentCategory, Region } from "@/lib/types";
import { listRanked } from "@/domains/establishments/queries";
import { getActiveSponsored } from "@/domains/sponsored/queries";
import { SponsoredCard } from "@/domains/sponsored/components/SponsoredCard";
import { FilterChips } from "@/domains/establishments/components/FilterChips";
import { EstablishmentCard } from "@/domains/establishments/components/EstablishmentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorText } from "@/components/ui/Field";
import { TopBar } from "@/components/ui/TopBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Explorar" };

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; regiao?: string }>;
}) {
  const params = await searchParams;

  const category = CATEGORIES.find((c) => c === params.categoria) as
    | EstablishmentCategory
    | undefined;
  const region = REGIONS.find((r) => r === params.regiao) as Region | undefined;

  const [{ data: ranked, error }, sponsored] = await Promise.all([
    listRanked({ category, region }),
    getActiveSponsored("feed_top"),
  ]);

  // Prioridade premium: vale so para a ORDEM DE EXIBICAO da vitrine no feed.
  // A nota e o ranking da home continuam 100% pelas avaliacoes reais.
  const data = [
    ...ranked.filter((e) => e.plan === "premium"),
    ...ranked.filter((e) => e.plan !== "premium"),
  ];

  const currentParams = { categoria: params.categoria, regiao: params.regiao };

  return (
    <main>
      <TopBar title="Explorar" />

      <div className="space-y-1 py-2">
        <FilterChips
          basePath="/explorar"
          param="categoria"
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
          current={params.categoria}
          currentParams={currentParams}
        />
        <FilterChips
          basePath="/explorar"
          param="regiao"
          options={REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))}
          current={params.regiao}
          currentParams={currentParams}
        />
      </div>

      <section className="space-y-4 px-4 py-3">
        {sponsored.length > 0 && (
          <div className="space-y-2">
            {sponsored.map(
              (placement) =>
                placement.establishment && (
                  <SponsoredCard
                    key={placement.id}
                    e={placement.establishment}
                  />
                ),
            )}
          </div>
        )}

        {error && <ErrorText>{error}</ErrorText>}

        {!error && data.length === 0 && (
          <EmptyState
            title="Nada por aqui ainda"
            description="Nenhum lugar encontrado com esses filtros."
          />
        )}

        {data.map((e) => (
          <EstablishmentCard key={e.id} e={e} />
        ))}
      </section>
    </main>
  );
}
