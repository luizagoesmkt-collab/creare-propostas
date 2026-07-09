"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { CATEGORY_LABELS_SINGULAR, REGION_LABELS } from "@/lib/constants";
import { RatingStars } from "@/components/ui/RatingStars";
import { logEvent } from "@/domains/analytics/actions";
import type { ConciergeCard } from "@/lib/types";

/** Cartao de recomendacao do concierge: sempre um lugar real vindo do banco. */
export function RecommendationCard({ card }: { card: ConciergeCard }) {
  const destination =
    card.lat !== null && card.lng !== null
      ? `${card.lat},${card.lng}`
      : encodeURIComponent(card.address ?? card.name);

  return (
    <div className="w-60 overflow-hidden rounded-2xl border border-night-line bg-night-card">
      <Link href={`/e/${card.slug}`} className="block">
        <div className="relative aspect-[16/10] bg-night-soft">
          {card.cover_url ? (
            <img
              src={card.cover_url}
              alt={`Foto de ${card.name}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-sea-deep to-night">
              <span className="text-3xl font-black text-sand/20">
                {card.name.slice(0, 1)}
              </span>
            </div>
          )}
        </div>
        <div className="px-3 pt-2">
          <p className="truncate text-sm font-bold text-sand">{card.name}</p>
          <p className="truncate text-[11px] text-sand-dim">
            {CATEGORY_LABELS_SINGULAR[card.category]} · {REGION_LABELS[card.region]}
          </p>
          {card.review_count > 0 && (
            <span className="mt-0.5 flex items-center gap-1 text-xs">
              <RatingStars value={card.rating_avg} size={11} />
              <span className="font-semibold">{card.rating_avg.toFixed(1)}</span>
              <span className="text-sand-dim">({card.review_count})</span>
            </span>
          )}
        </div>
      </Link>
      <div className="flex gap-1.5 p-2.5">
        <button
          onClick={() => {
            void logEvent(card.id, "route_request");
            window.open(
              `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
              "_blank",
              "noopener",
            );
          }}
          className="flex-1 rounded-lg bg-sea px-2 py-1.5 text-[11px] font-semibold text-white"
        >
          Traçar rota
        </button>
        <Link
          href={`/e/${card.slug}`}
          className="flex-1 rounded-lg border border-night-line px-2 py-1.5 text-center text-[11px] font-semibold text-sand"
        >
          Ver perfil
        </Link>
      </div>
    </div>
  );
}
