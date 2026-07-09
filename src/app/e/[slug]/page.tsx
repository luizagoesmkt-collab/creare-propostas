import { notFound } from "next/navigation";
import {
  CATEGORY_LABELS_SINGULAR,
  MOMENT_LABELS,
  REGION_LABELS,
  WEEKDAYS,
  priceLabel,
} from "@/lib/constants";
import { getBySlug } from "@/domains/establishments/queries";
import { listByEstablishment, getMyReview } from "@/domains/reviews/queries";
import { getSessionProfile } from "@/domains/auth/actions";
import { isSaved } from "@/domains/saves/actions";
import { logEvent } from "@/domains/analytics/actions";
import { MediaGallery } from "@/domains/establishments/components/MediaGallery";
import { TipsCarousel } from "@/domains/establishments/components/TipsCarousel";
import { RouteButton } from "@/domains/establishments/components/RouteButton";
import { CoverImage } from "@/domains/establishments/components/CoverImage";
import { VerifiedBadge } from "@/domains/establishments/components/EstablishmentCard";
import { SaveButton } from "@/domains/saves/components/SaveButton";
import { ReviewForm } from "@/domains/reviews/components/ReviewForm";
import { ReviewList } from "@/domains/reviews/components/ReviewList";
import { RatingStars } from "@/components/ui/RatingStars";
import { TopBar } from "@/components/ui/TopBar";

export const dynamic = "force-dynamic";

export default async function EstablishmentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const establishment = await getBySlug(slug);
  if (!establishment) notFound();

  const [reviews, myReview, profile, saved] = await Promise.all([
    listByEstablishment(establishment.id),
    getMyReview(establishment.id),
    getSessionProfile(),
    isSaved(establishment.id),
  ]);

  // Alimenta a metrica de visualizacoes do painel do estabelecimento.
  void logEvent(establishment.id, "view");

  const score = establishment.ranking_scores;
  const featuredVideo = establishment.media.find((m) => m.kind === "video");

  return (
    <main>
      <TopBar title={establishment.name} backHref="/" />

      {/* Capa. Premium com video: o video vertical vira o destaque do topo. */}
      {establishment.plan === "premium" && featuredVideo ? (
        <div className="relative mx-auto aspect-[9/16] max-h-[70dvh] w-full bg-night-soft">
          <video
            src={featuredVideo.url}
            className="h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            controls
          />
        </div>
      ) : (
        <div className="relative aspect-[4/3] w-full bg-night-soft">
          <CoverImage url={establishment.cover_url} name={establishment.name} />
        </div>
      )}

      {/* Cabecalho: identidade (vitrine) + nota (reputacao, nunca editavel pelo owner) */}
      <section className="space-y-3 px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-sand">
                {establishment.name}
              </h1>
              {(establishment.verified || establishment.plan === "premium") && <VerifiedBadge />}
            </div>
            <p className="text-sm text-sand-dim">
              {CATEGORY_LABELS_SINGULAR[establishment.category]} ·{" "}
              {REGION_LABELS[establishment.region]}
              {establishment.price_level
                ? ` · ${priceLabel(establishment.price_level)}`
                : ""}
            </p>
            {score && score.review_count > 0 ? (
              <span className="mt-1 flex items-center gap-1.5 text-sm">
                <RatingStars value={Number(score.rating_avg)} />
                <span className="font-bold">
                  {Number(score.rating_avg).toFixed(1)}
                </span>
                <span className="text-xs text-sand-dim">
                  {score.review_count}{" "}
                  {score.review_count === 1 ? "avaliação" : "avaliações"}
                </span>
              </span>
            ) : (
              <span className="mt-1 block text-xs text-sand-dim">
                Sem avaliações ainda
              </span>
            )}
          </div>
          <SaveButton
            establishmentId={establishment.id}
            slug={establishment.slug}
            initialSaved={saved}
            loggedIn={Boolean(profile)}
          />
        </div>

        {establishment.description && (
          <p className="text-sm leading-relaxed text-sand/90">
            {establishment.description}
          </p>
        )}

        {establishment.moments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {establishment.moments.map((moment) => (
              <span
                key={moment}
                className="rounded-full border border-night-line bg-night-card px-2.5 py-1 text-[11px] font-semibold text-sand-dim"
              >
                {MOMENT_LABELS[moment]}
              </span>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <RouteButton
            establishmentId={establishment.id}
            lat={establishment.lat}
            lng={establishment.lng}
            address={establishment.address}
            name={establishment.name}
          />
          {establishment.whatsapp && (
            <a
              href={`https://wa.me/${establishment.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl border border-night-line bg-night-card px-4 py-2.5 text-sm font-semibold text-sand hover:border-sea"
            >
              WhatsApp
            </a>
          )}
          {establishment.instagram && (
            <a
              href={`https://instagram.com/${establishment.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl border border-night-line bg-night-card px-4 py-2.5 text-sm font-semibold text-sand hover:border-sea"
            >
              Instagram
            </a>
          )}
        </div>
      </section>

      {/* Vitrine: galeria e dicas, controladas pelo estabelecimento */}
      <div className="space-y-5 py-1">
        <MediaGallery media={establishment.media} name={establishment.name} />
        <TipsCarousel tips={establishment.tips} />
      </div>

      {/* Horarios e endereco */}
      {(Object.keys(establishment.opening_hours).length > 0 ||
        establishment.address) && (
        <section className="space-y-2 px-4 py-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-sand-dim">
            Horários e endereço
          </h2>
          {establishment.address && (
            <p className="text-sm text-sand/90">{establishment.address}</p>
          )}
          {Object.keys(establishment.opening_hours).length > 0 && (
            <ul className="rounded-2xl border border-night-line bg-night-card p-3 text-sm">
              {WEEKDAYS.filter((d) => establishment.opening_hours[d.key]).map(
                (day) => (
                  <li
                    key={day.key}
                    className="flex justify-between py-1 text-sand/90"
                  >
                    <span className="text-sand-dim">{day.label}</span>
                    <span>{establishment.opening_hours[day.key]}</span>
                  </li>
                ),
              )}
            </ul>
          )}
        </section>
      )}

      {/* Reputacao: avaliacoes reais, fora do controle do estabelecimento */}
      <section className="space-y-4 px-4 py-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-sand-dim">
            Avaliações de viajantes
          </h2>
          <p className="text-[11px] text-sand-dim">
            Escritas por quem foi. O estabelecimento não edita nem remove
            avaliações.
          </p>
        </div>

        <ReviewForm
          establishmentId={establishment.id}
          slug={establishment.slug}
          existing={myReview}
          loggedIn={Boolean(profile)}
          isTourist={profile?.role === "tourist"}
        />

        <ReviewList reviews={reviews} />
      </section>
    </main>
  );
}
