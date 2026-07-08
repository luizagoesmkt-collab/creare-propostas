import type { Tip } from "@/lib/types";

/** Dicas do estabelecimento em formato de conteudo, controladas pelo owner. */
export function TipsCarousel({ tips }: { tips: Tip[] }) {
  if (tips.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="px-4 text-sm font-bold uppercase tracking-wide text-sand-dim">
        Dicas da casa
      </h2>
      <div className="scroll-snap-row px-4">
        {tips.map((tip) => (
          <article
            key={tip.id}
            className="w-[78%] max-w-72 rounded-2xl border border-night-line bg-gradient-to-br from-sea-deep/60 to-night-card p-4"
          >
            <h3 className="mb-1 font-bold text-sand">{tip.title}</h3>
            <p className="text-sm leading-relaxed text-sand/90">{tip.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
