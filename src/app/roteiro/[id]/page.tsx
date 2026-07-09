import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PERIOD_LABELS, REGION_LABELS } from "@/lib/constants";
import type {
  Itinerary,
  ItineraryItemWithEstablishment,
  ItineraryPeriod,
  RankedEstablishment,
} from "@/lib/types";
import { TopBar } from "@/components/ui/TopBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { CoverImage } from "@/domains/establishments/components/CoverImage";
import { ItineraryItemControls, AddFromSaved, DeleteItineraryButton } from "./controls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Roteiro" };

const PERIODS: ItineraryPeriod[] = ["manha", "tarde", "noite"];

export default async function ItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: itinerary } = await supabase
    .from("itineraries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!itinerary) notFound();

  const { data: itemsData } = await supabase
    .from("itinerary_items")
    .select("*, establishment:establishments(*, ranking_scores(*))")
    .eq("itinerary_id", id)
    .order("position");

  const items = ((itemsData ?? []) as unknown as ItineraryItemWithEstablishment[]).filter(
    (item) => item.establishment !== null,
  );

  // Lugares salvos ainda fora do roteiro, para o seletor de adicionar
  const { data: savedData } = await supabase
    .from("saves")
    .select("establishment:establishments(id, name, region)")
    .eq("tourist_id", user?.id ?? "");
  const inItinerary = new Set(items.map((item) => item.establishment_id));
  const savedOptions = ((savedData ?? []) as unknown as {
    establishment: Pick<RankedEstablishment, "id" | "name" | "region"> | null;
  }[])
    .map((row) => row.establishment)
    .filter(
      (e): e is Pick<RankedEstablishment, "id" | "name" | "region"> =>
        e !== null && !inItinerary.has(e.id),
    );

  return (
    <main>
      <TopBar
        title={(itinerary as Itinerary).name}
        backHref="/roteiro"
        action={<DeleteItineraryButton itineraryId={id} />}
      />
      <div className="space-y-5 px-4 py-4">
        <AddFromSaved itineraryId={id} options={savedOptions} />

        {items.length === 0 && (
          <EmptyState
            title="Roteiro vazio"
            description="Adicione lugares salvos acima, escolhendo o período do dia."
          >
            <Link href="/salvos" className="text-sm font-semibold text-sea-glow">
              Salvar mais lugares
            </Link>
          </EmptyState>
        )}

        {PERIODS.map((period) => {
          const periodItems = items.filter((item) => item.period === period);
          if (periodItems.length === 0) return null;
          return (
            <section key={period} className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-sand-dim">
                {PERIOD_LABELS[period]}
              </h2>
              <ul className="space-y-2 border-l-2 border-night-line pl-3">
                {periodItems.map((item) => {
                  const e = item.establishment as RankedEstablishment;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl border border-night-line bg-night-card p-2.5"
                    >
                      <Link
                        href={`/e/${e.slug}`}
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-night-soft"
                      >
                        <CoverImage url={e.cover_url} name={e.name} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={`/e/${e.slug}`}>
                          <p className="truncate text-sm font-bold text-sand">
                            {e.name}
                          </p>
                        </Link>
                        <p className="truncate text-xs text-sand-dim">
                          {REGION_LABELS[e.region]}
                        </p>
                      </div>
                      <ItineraryItemControls
                        itemId={item.id}
                        itineraryId={id}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
