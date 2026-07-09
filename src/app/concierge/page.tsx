import type { Metadata } from "next";
import Link from "next/link";
import { getSessionProfile } from "@/domains/auth/actions";
import { TopBar } from "@/components/ui/TopBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ChatClient } from "./ChatClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Concierge" };

export default async function ConciergePage() {
  const profile = await getSessionProfile();

  return (
    <main className="flex min-h-[calc(100dvh-5rem)] flex-col">
      <TopBar title="Concierge 24h" />
      {profile ? (
        <ChatClient displayName={profile.display_name} />
      ) : (
        <div className="px-4 py-8">
          <EmptyState
            title="Seu concierge local, 24 horas"
            description="Pergunte onde comer agora, o que fazer à noite gastando pouco, plano B para dia de chuva. Ele responde com lugares reais e avaliações de verdade."
          >
            <Link
              href="/login?next=/concierge"
              className="mt-2 rounded-xl bg-sea px-4 py-2.5 text-sm font-semibold text-white"
            >
              Entrar para conversar
            </Link>
          </EmptyState>
        </div>
      )}
    </main>
  );
}
