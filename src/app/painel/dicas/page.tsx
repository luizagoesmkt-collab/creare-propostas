import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/domains/auth/actions";
import { getMine } from "@/domains/establishments/queries";
import { createClient } from "@/lib/supabase/server";
import type { Tip } from "@/lib/types";
import { TopBar } from "@/components/ui/TopBar";
import { TipsManager } from "./TipsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Dicas da casa" };

export default async function TipsPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/painel/dicas");

  const establishment = await getMine();
  if (!establishment) redirect("/painel");

  const supabase = await createClient();
  const { data } = await supabase
    .from("tips")
    .select("*")
    .eq("establishment_id", establishment.id)
    .order("position");

  return (
    <main>
      <TopBar title="Dicas da casa" backHref="/painel" />
      <div className="px-4 py-4">
        <TipsManager
          establishmentId={establishment.id}
          tips={(data as Tip[]) ?? []}
        />
      </div>
    </main>
  );
}
