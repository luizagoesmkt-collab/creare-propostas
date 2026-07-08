/* eslint-disable @next/next/no-img-element */
import type { ReviewWithAuthor } from "@/lib/types";
import { RatingStars } from "@/components/ui/RatingStars";

export function ReviewList({ reviews }: { reviews: ReviewWithAuthor[] }) {
  if (reviews.length === 0) {
    return (
      <p className="text-sm text-sand-dim">
        Ainda não há avaliações. Foi lá? Conte como foi.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li
          key={review.id}
          className="rounded-2xl border border-night-line bg-night-card p-4"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="truncate text-sm font-bold text-sand">
              {review.profiles?.display_name ?? "Viajante"}
            </span>
            <RatingStars value={review.rating} />
          </div>
          <p className="text-sm leading-relaxed text-sand/90">{review.body}</p>
          {review.photo_url && (
            <img
              src={review.photo_url}
              alt="Foto enviada na avaliação"
              className="mt-3 max-h-64 w-full rounded-xl object-cover"
              loading="lazy"
            />
          )}
          <p className="mt-2 text-[11px] text-sand-dim">
            {new Date(review.created_at).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </p>
        </li>
      ))}
    </ul>
  );
}
