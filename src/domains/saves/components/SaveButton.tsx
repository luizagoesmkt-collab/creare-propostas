"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleSave } from "@/domains/saves/actions";

export function SaveButton({
  establishmentId,
  slug,
  initialSaved,
  loggedIn,
}: {
  establishmentId: string;
  slug: string;
  initialSaved: boolean;
  loggedIn: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const handleClick = () => {
    if (!loggedIn) {
      router.push(`/login?next=/e/${slug}`);
      return;
    }
    setError(null);
    const previous = saved;
    setSaved(!previous);
    startTransition(async () => {
      const result = await toggleSave(establishmentId, slug);
      if (!result.ok) {
        setSaved(previous);
        setError(result.error);
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
          saved
            ? "border-sand bg-sand text-night"
            : "border-night-line bg-night-card text-sand hover:border-sand"
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4h12v17l-6-4-6 4V4Z" />
        </svg>
        {saved ? "Salvo" : "Salvar"}
      </button>
      {error && <span className="text-[11px] text-coral">{error}</span>}
    </div>
  );
}
