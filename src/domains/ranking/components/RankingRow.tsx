import Link from "next/link";
import {
  CATEGORY_LABELS_SINGULAR,
  REGION_LABELS,
} from "@/lib/constants";
import type { RankedEstablishment } from "@/lib/types";
import { RatingStars } from "@/components/ui/RatingStars";
import { VerifiedBadge } from "@/domains/establishments/components/EstablishmentCard";
import { CoverImage } from "@/domains/establishments/components/CoverImage";

/**
 * Linha do ranking com sensacao de disputa: mostra a posicao e a seta de quem
 * subiu ou caiu desde o ultimo fechamento de posicoes.
 */
export function RankingRow({
  e,
  position,
}: {
  e: RankedEstablishment;
  position: number;
}) {
  const score = e.ranking_scores;

  return (
    <Link
      href={`/e/${e.slug}`}
      className="flex items-center gap-3 rounded-2xl border border-night-line bg-night-card p-2.5 transition-transform active:scale-[0.99]"
    >
      <div className="flex w-8 flex-col items-center">
        <span
          className={`text-lg font-black ${
            position <= 3 ? "text-sand" : "text-sand-dim"
          }`}
        >
          {position}
        </span>
        <RankDelta score={score} />
      </div>

      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-night-soft">
        <CoverImage url={e.cover_url} name={e.name} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate font-bold text-sand">{e.name}</p>
          {(e.verified || e.plan === "premium") && <VerifiedBadge />}
        </div>
        <p className="truncate text-xs text-sand-dim">
          {CATEGORY_LABELS_SINGULAR[e.category]} · {REGION_LABELS[e.region]}
        </p>
        {score && score.review_count > 0 ? (
          <span className="mt-0.5 flex items-center gap-1 text-xs">
            <RatingStars value={Number(score.rating_avg)} size={12} />
            <span className="font-semibold">
              {Number(score.rating_avg).toFixed(1)}
            </span>
            <span className="text-sand-dim">({score.review_count})</span>
          </span>
        ) : (
          <span className="text-xs text-sand-dim">Seja o primeiro a avaliar</span>
        )}
      </div>
    </Link>
  );
}

function RankDelta({
  score,
}: {
  score: RankedEstablishment["ranking_scores"];
}) {
  if (!score?.rank_position || !score.prev_rank_position) {
    return <span className="text-[10px] text-sand-dim">novo</span>;
  }
  const delta = score.prev_rank_position - score.rank_position;
  if (delta > 0) {
    return (
      <span className="text-[10px] font-bold text-emerald-400">▲ {delta}</span>
    );
  }
  if (delta < 0) {
    return (
      <span className="text-[10px] font-bold text-coral">▼ {Math.abs(delta)}</span>
    );
  }
  return <span className="text-[10px] text-sand-dim">=</span>;
}
