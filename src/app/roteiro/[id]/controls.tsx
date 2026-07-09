"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addToItinerary,
  deleteItinerary,
  moveItineraryItem,
  removeItineraryItem,
} from "@/domains/itineraries/actions";
import { PERIOD_LABELS } from "@/lib/constants";
import type { ItineraryPeriod, RankedEstablishment } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ErrorText, Select } from "@/components/ui/Field";

export function AddFromSaved({
  itineraryId,
  options,
}: {
  itineraryId: string;
  options: Pick<RankedEstablishment, "id" | "name" | "region">[];
}) {
  const [establishmentId, setEstablishmentId] = useState("");
  const [period, setPeriod] = useState<ItineraryPeriod>("manha");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (options.length === 0) {
    return (
      <p className="rounded-xl border border-night-line bg-night-card px-3.5 py-2.5 text-xs text-sand-dim">
        Para adicionar lugares aqui, salve estabelecimentos no perfil deles
        (botão Salvar). Todos os seus salvos já estão neste roteiro ou você ainda
        não salvou nenhum.
      </p>
    );
  }

  return (
    <div className="space-y-2 rounded-2xl border border-night-line bg-night-card p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-sand-dim">
        Adicionar lugar salvo
      </p>
      <div className="flex flex-col gap-2">
        <Select
          value={establishmentId}
          onChange={(event) => setEstablishmentId(event.target.value)}
        >
          <option value="">Escolha um lugar salvo</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Select
            value={period}
            onChange={(event) =>
              setPeriod(event.target.value as ItineraryPeriod)
            }
          >
            {(Object.keys(PERIOD_LABELS) as ItineraryPeriod[]).map((key) => (
              <option key={key} value={key}>
                {PERIOD_LABELS[key]}
              </option>
            ))}
          </Select>
          <Button
            disabled={pending || !establishmentId}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const result = await addToItinerary(
                  itineraryId,
                  establishmentId,
                  period,
                );
                if (!result.ok) setError(result.error);
                else setEstablishmentId("");
              });
            }}
            className="shrink-0"
          >
            {pending ? "Adicionando..." : "Adicionar"}
          </Button>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

export function ItineraryItemControls({
  itemId,
  itineraryId,
}: {
  itemId: string;
  itineraryId: string;
}) {
  const [pending, startTransition] = useTransition();

  const buttonClass =
    "rounded-lg border border-night-line p-1.5 text-sand-dim hover:text-sand disabled:opacity-40";

  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        aria-label="Mover para cima"
        disabled={pending}
        onClick={() =>
          startTransition(() =>
            moveItineraryItem(itemId, itineraryId, "up").then(() => undefined),
          )
        }
        className={buttonClass}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6"/></svg>
      </button>
      <button
        aria-label="Mover para baixo"
        disabled={pending}
        onClick={() =>
          startTransition(() =>
            moveItineraryItem(itemId, itineraryId, "down").then(() => undefined),
          )
        }
        className={buttonClass}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <button
        aria-label="Remover do roteiro"
        disabled={pending}
        onClick={() =>
          startTransition(() =>
            removeItineraryItem(itemId, itineraryId).then(() => undefined),
          )
        }
        className="rounded-lg border border-coral/40 p-1.5 text-coral disabled:opacity-40"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
  );
}

export function DeleteItineraryButton({ itineraryId }: { itineraryId: string }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="text-xs font-semibold text-sand-dim hover:text-coral"
      >
        Excluir
      </button>
    );
  }
  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteItinerary(itineraryId);
          router.push("/roteiro");
        })
      }
      className="text-xs font-bold text-coral"
    >
      {pending ? "Excluindo..." : "Confirmar exclusão"}
    </button>
  );
}
