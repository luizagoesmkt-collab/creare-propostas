import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/domains/auth/actions";
import { getMine } from "@/domains/establishments/queries";
import { createClient } from "@/lib/supabase/server";
import type { Media } from "@/lib/types";
import { TopBar } from "@/components/ui/TopBar";
import { MediaManager } from "./MediaManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Fotos e vídeos" };

export default async function MediaPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/painel/midia");

  const establishment = await getMine();
  if (!establishment) redirect("/painel");

  const supabase = await createClient();
  const { data } = await supabase
    .from("media")
    .select("*")
    .eq("establishment_id", establishment.id)
    .order("position");

  return (
    <main>
      <TopBar title="Fotos e vídeos" backHref="/painel" />
      <div className="px-4 py-4">
        <MediaManager
          establishmentId={establishment.id}
          coverUrl={establishment.cover_url}
          initialMedia={(data as Media[]) ?? []}
        />
      </div>
    </main>
  );
}
