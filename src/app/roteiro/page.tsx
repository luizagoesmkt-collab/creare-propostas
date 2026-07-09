import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Itinerary } from "@/lib/types";
import { TopBar } from "@/components/ui/TopBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewItineraryForm } from "./NewItineraryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Meus roteiros" };

export default async function ItinerariesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("itineraries")
    .select("*, itinerary_items(id)")
    .eq("tourist_id", user?.id ?? "")
    .order("created_at", { ascending: false });

  const itineraries = (data ?? []) as (Itinerary & {
    itinerary_items: { id: string }[];
  })[];

  return (
    <main>
      <TopBar title="Meus roteiros" />
      <div className="space-y-4 px-4 py-4">
        <p className="text-sm text-sand-dim">
          Monte a sequência da sua viagem com os lugares que você salvou, ou peça
          ao concierge para montar um roteiro por você.
        </p>

        <NewItineraryForm />

        {itineraries.length === 0 ? (
          <EmptyState
            title="Nenhum roteiro ainda"
            description="Crie um roteiro acima e adicione lugares a partir dos seus salvos."
          >
            <Link href="/salvos" className="text-sm font-semibold text-sea-glow">
              Ver meus lugares salvos
            </Link>
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {itineraries.map((itinerary) => (
              <li key={itinerary.id}>
                <Link
                  href={`/roteiro/${itinerary.id}`}
                  className="flex items-center justify-between rounded-2xl border border-night-line bg-night-card p-4 transition-colors hover:border-sea"
                >
                  <div>
                    <p className="font-bold text-sand">{itinerary.name}</p>
                    <p className="text-xs text-sand-dim">
                      {itinerary.itinerary_items.length}{" "}
                      {itinerary.itinerary_items.length === 1
                        ? "lugar"
                        : "lugares"}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-sea-glow">
                    Abrir
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="text-center text-xs text-sand-dim">
          Seus lugares salvos ficam em{" "}
          <Link href="/salvos" className="font-semibold text-sea-glow">
            Salvos
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
