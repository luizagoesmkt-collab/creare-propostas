import Link from "next/link";
import {
  CATEGORY_LABELS_SINGULAR,
  REGION_LABELS,
  priceLabel,
} from "@/lib/constants";
import type { RankedEstablishment } from "@/lib/types";
import { RatingStars } from "@/components/ui/RatingStars";
import { CoverImage } from "./CoverImage";

/** Card grande do feed de descoberta: a midia do lugar e o protagonista. */
export function EstablishmentCard({ e }: { e: RankedEstablishment }) {
  const score = e.ranking_scores;

  return (
    <Link
      href={`/e/${e.slug}`}
      className="block overflow-hidden rounded-2xl border border-night-line bg-night-card transition-transform active:scale-[0.99]"
    >
      <div className="relative aspect-[4/3] w-full bg-night-soft">
        <CoverImage url={e.cover_url} name={e.name} />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-lg font-bold text-white">{e.name}</h3>
            {(e.verified || e.plan === "premium") && <VerifiedBadge />}
          </div>
          <p className="text-xs text-white/80">
            {CATEGORY_LABELS_SINGULAR[e.category]} · {REGION_LABELS[e.region]}
            {e.price_level ? ` · ${priceLabel(e.price_level)}` : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between px-3 py-2.5">
        {score && score.review_count > 0 ? (
          <span className="flex items-center gap-1.5 text-sm">
            <RatingStars value={Number(score.rating_avg)} />
            <span className="font-semibold">{Number(score.rating_avg).toFixed(1)}</span>
            <span className="text-xs text-sand-dim">
              ({score.review_count})
            </span>
          </span>
        ) : (
          <span className="text-xs text-sand-dim">Sem avaliações ainda</span>
        )}
        <span className="text-xs font-semibold text-sea-glow">Ver perfil</span>
      </div>
    </Link>
  );
}

export function VerifiedBadge() {
  return (
    <span
      title="Verificado pela plataforma"
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sea/90 px-1.5 py-0.5 text-[10px] font-bold text-white"
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 13l4 4L19 7" />
      </svg>
      Verificado
    </span>
  );
}
