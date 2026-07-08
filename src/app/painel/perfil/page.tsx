import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/domains/auth/actions";
import { getMine } from "@/domains/establishments/queries";
import { TopBar } from "@/components/ui/TopBar";
import { EstablishmentForm } from "./EstablishmentForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Editar vitrine" };

export default async function ProfileEditorPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/painel/perfil");
  if (profile.role === "tourist") redirect("/painel");

  const establishment = await getMine();

  return (
    <main>
      <TopBar
        title={establishment ? "Editar vitrine" : "Cadastrar estabelecimento"}
        backHref="/painel"
      />
      <div className="px-4 py-4">
        <EstablishmentForm establishment={establishment} />
      </div>
    </main>
  );
}
