/* eslint-disable @next/next/no-img-element */
import type { Media } from "@/lib/types";

/**
 * Galeria da vitrine: fotos e videos verticais em carrossel horizontal,
 * estetica de feed. O conteudo do estabelecimento e o protagonista.
 */
export function MediaGallery({ media, name }: { media: Media[]; name: string }) {
  if (media.length === 0) return null;

  return (
    <div className="scroll-snap-row px-4">
      {media.map((item) => (
        <div
          key={item.id}
          className="relative aspect-[9/16] w-[68%] max-w-64 overflow-hidden rounded-2xl border border-night-line bg-night-soft"
        >
          {item.kind === "video" ? (
            <video
              src={item.url}
              className="h-full w-full object-cover"
              controls
              playsInline
              muted
              preload="metadata"
            />
          ) : (
            <img
              src={item.url}
              alt={`Foto de ${name}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          )}
        </div>
      ))}
    </div>
  );
}
