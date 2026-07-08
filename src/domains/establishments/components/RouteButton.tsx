"use client";

import { logEvent } from "@/domains/analytics/actions";

/** Abre a rota no app de mapas e registra o pedido no painel do estabelecimento. */
export function RouteButton({
  establishmentId,
  lat,
  lng,
  address,
  name,
}: {
  establishmentId: string;
  lat: number | null;
  lng: number | null;
  address: string | null;
  name: string;
}) {
  const destination =
    lat !== null && lng !== null
      ? `${lat},${lng}`
      : encodeURIComponent(address ?? name);

  const handleClick = () => {
    void logEvent(establishmentId, "route_request");
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
      "_blank",
      "noopener",
    );
  };

  return (
    <button
      onClick={handleClick}
      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sea px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sea-glow"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      Traçar rota
    </button>
  );
}
