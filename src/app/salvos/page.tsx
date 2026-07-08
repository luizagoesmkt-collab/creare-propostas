import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { RankedEstablishment } from "@/lib/types";
import { EstablishmentCard } from "@/domains/establishments/components/EstablishmentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { TopBar } from "@/components/ui/TopBar";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Salvos" };

interface SaveRow {
  establishment: RankedEstablishment | null;
}

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("saves")
    .select("establishment:establishments(*, ranking_scores(*))")
    .eq("tourist_id", user?.id ?? "")
    .order("created_at", { ascending: false });

  const saved = ((data ?? []) as unknown as SaveRow[])
    .map((row) => row.establishment)
    .filter((e): e is RankedEstablishment => e !== null);

  return (
    <main>
      <TopBar title="Lugares salvos" />
      <section className="space-y-4 px-4 py-4">
        {saved.length === 0 ? (
          <EmptyState
            title="Nenhum lugar salvo ainda"
            description="Toque em salvar no perfil de um lugar para montar sua lista da viagem."
          >
            <Link href="/" className="text-sm font-semibold text-sea-glow">
              Ver o ranking
            </Link>
          </EmptyState>
        ) : (
          saved.map((e) => <EstablishmentCard key={e.id} e={e} />)
        )}
      </section>
    </main>
  );
}
