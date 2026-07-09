import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/domains/auth/actions";
import { getMine } from "@/domains/establishments/queries";
import { getDailySeries, getDashboardMetrics } from "@/domains/analytics/actions";
import { MetricsChart } from "@/domains/analytics/components/MetricsChart";
import { createClient } from "@/lib/supabase/server";
import type { RankingScore } from "@/lib/types";
import { TopBar } from "@/components/ui/TopBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { SignOutButton } from "./SignOutButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?next=/painel");

  if (profile.role === "tourist") {
    return (
      <main>
        <TopBar title="Minha conta" action={<SignOutButton />} />
        <div className="space-y-4 px-4 py-5">
          <p className="text-sm text-sand-dim">
            Olá, <span className="font-semibold text-sand">{profile.display_name}</span>.
            Sua conta é de turista: explore, salve e avalie os lugares da viagem.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/salvos"
              className="rounded-2xl border border-night-line bg-night-card p-4 text-sm font-semibold text-sand"
            >
              Meus lugares salvos
            </Link>
            <Link
              href="/"
              className="rounded-2xl border border-night-line bg-night-card p-4 text-sm font-semibold text-sand"
            >
              Ver o ranking
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const establishment = await getMine();

  if (!establishment) {
    return (
      <main>
        <TopBar title="Painel" action={<SignOutButton />} />
        <div className="px-4 py-6">
          <EmptyState
            title="Crie a vitrine do seu negócio"
            description="Cadastre seu estabelecimento para aparecer no guia e receber avaliações de turistas."
          >
            <Link
              href="/painel/perfil"
              className="mt-2 rounded-xl bg-sea px-4 py-2.5 text-sm font-semibold text-white"
            >
              Cadastrar estabelecimento
            </Link>
          </EmptyState>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const isPremium = establishment.plan === "premium";
  const [metrics, { data: scoreRow }, series] = await Promise.all([
    getDashboardMetrics(establishment.id),
    supabase
      .from("ranking_scores")
      .select("*")
      .eq("establishment_id", establishment.id)
      .maybeSingle(),
    isPremium ? getDailySeries(establishment.id) : Promise.resolve(null),
  ]);
  const score = scoreRow as RankingScore | null;

  return (
    <main>
      <TopBar title="Painel" action={<SignOutButton />} />
      <div className="space-y-5 px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-sand">{establishment.name}</h2>
            <p className="text-xs text-sand-dim">
              {establishment.is_active
                ? "Perfil ativo e visível no guia"
                : "Perfil pausado (invisível para turistas)"}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
              isPremium
                ? "bg-sand text-night"
                : "border border-night-line text-sand-dim"
            }`}
          >
            {isPremium ? "Premium" : "Plano gratuito"}
          </span>
        </div>

        {/* Metricas de alcance da vitrine */}
        <div className="grid grid-cols-2 gap-2">
          <MetricCard label="Visualizações" value={metrics.views} />
          <MetricCard label="Salvamentos" value={metrics.saves} />
          <MetricCard label="Pedidos de rota" value={metrics.routeRequests} />
          <MetricCard label="Entradas em roteiro" value={metrics.itineraryAdds} />
        </div>

        {/* Painel avançado: exclusivo premium. Melhora exposição e dados,
            nunca a nota: a reputação continua 100% dos turistas. */}
        {isPremium && series ? (
          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-sand-dim">
              Evolução (painel premium)
            </h3>
            <MetricsChart series={series} />
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-night-line p-4">
            <p className="text-sm font-bold text-sand">
              Vitrine premium: mais destaque, mais dados
            </p>
            <p className="mt-1 text-xs leading-relaxed text-sand-dim">
              Vídeo em destaque no topo do perfil, prioridade de exibição na sua
              categoria, selo de verificado e gráfico de evolução de
              visualizações, salvamentos, rotas e roteiros. O premium melhora a
              exposição da sua vitrine, nunca a sua nota: a avaliação continua
              sendo 100% dos turistas. Fale com a equipe Partiu Bahia para
              ativar.
            </p>
          </div>
        )}

        {/* Reputacao: somente leitura para o owner, calculada pelo sistema */}
        <div className="rounded-2xl border border-night-line bg-night-card p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-sand-dim">
            Reputação (calculada pela plataforma)
          </p>
          <div className="mt-2 flex items-end gap-4">
            <div>
              <p className="text-2xl font-black text-sand">
                {score && score.review_count > 0
                  ? Number(score.rating_avg).toFixed(1)
                  : "..."}
              </p>
              <p className="text-[11px] text-sand-dim">Nota média</p>
            </div>
            <div>
              <p className="text-2xl font-black text-sand">
                {score?.review_count ?? 0}
              </p>
              <p className="text-[11px] text-sand-dim">Avaliações</p>
            </div>
            <div>
              <p className="text-2xl font-black text-sand">
                {score?.rank_position ?? "..."}
              </p>
              <p className="text-[11px] text-sand-dim">Posição no ranking</p>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-sand-dim">
            A nota e o ranking vêm das avaliações reais dos turistas e não podem
            ser editados. Para subir: experiência boa, conteúdo novo na vitrine e
            clientes incentivados a avaliar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <PanelLink href="/painel/perfil" title="Editar vitrine" description="Nome, descrição, categoria, horários e localização" />
          <PanelLink href="/painel/midia" title="Fotos e vídeos" description="Galeria vertical que aparece no seu perfil" />
          <PanelLink href="/painel/dicas" title="Dicas da casa" description="Conteúdo em carrossel para conquistar o turista" />
          <PanelLink href={`/e/${establishment.slug}`} title="Ver perfil público" description="Como o turista vê seu estabelecimento" />
        </div>
      </div>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-night-line bg-night-card p-3 text-center">
      <p className="text-xl font-black text-sand">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-sand-dim">
        {label}
      </p>
    </div>
  );
}

function PanelLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-night-line bg-night-card p-4 transition-colors hover:border-sea"
    >
      <p className="text-sm font-bold text-sand">{title}</p>
      <p className="text-xs text-sand-dim">{description}</p>
    </Link>
  );
}
