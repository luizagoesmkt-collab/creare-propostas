import Link from "next/link";
import {
  CATEGORY_LABELS_SINGULAR,
  REGION_LABELS,
} from "@/lib/constants";
import type { RankedEstablishment } from "@/lib/types";
import { CoverImage } from "@/domains/establishments/components/CoverImage";
import { RatingStars } from "@/components/ui/RatingStars";

/**
 * Cartao de destaque pago. SEMPRE sinalizado como "Patrocinado", de forma
 * legivel, nunca disfarçado de conteudo organico. A nota exibida continua
 * sendo a real: patrocinio compra espaço, nunca reputacao.
 */
export function SponsoredCard({ e }: { e: RankedEstablishment }) {
  const score = e.ranking_scores;

  return (
    <Link
      href={`/e/${e.slug}`}
      className="flex items-center gap-3 rounded-2xl border border-sand-dim/40 bg-gradient-to-r from-night-card to-sea-deep/30 p-2.5"
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-night-soft">
        <CoverImage url={e.cover_url} name={e.name} />
      </div>
      <div className="min-w-0 flex-1">
        <span className="mb-0.5 inline-block rounded-md border border-sand-dim/50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-sand-dim">
          Patrocinado
        </span>
        <p className="truncate font-bold text-sand">{e.name}</p>
        <p className="truncate text-xs text-sand-dim">
          {CATEGORY_LABELS_SINGULAR[e.category]} · {REGION_LABELS[e.region]}
        </p>
        {score && score.review_count > 0 && (
          <span className="mt-0.5 flex items-center gap-1 text-xs">
            <RatingStars value={Number(score.rating_avg)} size={11} />
            <span className="font-semibold">
              {Number(score.rating_avg).toFixed(1)}
            </span>
            <span className="text-sand-dim">({score.review_count})</span>
          </span>
        )}
      </div>
    </Link>
  );
}
