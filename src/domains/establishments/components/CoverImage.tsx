/* eslint-disable @next/next/no-img-element */

/** Capa do estabelecimento com fallback elegante quando ainda nao ha foto. */
export function CoverImage({
  url,
  name,
}: {
  url: string | null;
  name: string;
}) {
  if (url) {
    return (
      <img
        src={url}
        alt={`Foto de ${name}`}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sea-deep to-night">
      <span className="text-5xl font-black text-sand/20">
        {name.slice(0, 1).toUpperCase()}
      </span>
    </div>
  );
}
