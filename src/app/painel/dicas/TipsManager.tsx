"use client";

import { useRef, useState, useTransition } from "react";
import { addTip, deleteTip } from "@/domains/establishments/actions";
import type { Tip } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Textarea } from "@/components/ui/Field";

export function TipsManager({
  establishmentId,
  tips,
}: {
  establishmentId: string;
  tips: Tip[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await addTip(establishmentId, formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        formRef.current?.reset();
      }
    });
  };

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
        <div>
          <Label htmlFor="title">Título da dica</Label>
          <Input
            id="title"
            name="title"
            required
            maxLength={80}
            placeholder="ex: Peça a moqueca de camarão"
          />
        </div>
        <div>
          <Label htmlFor="body">Texto</Label>
          <Textarea
            id="body"
            name="body"
            required
            maxLength={400}
            placeholder="A dica que só quem é da casa sabe dar."
          />
        </div>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={pending}>
          {pending ? "Publicando..." : "Publicar dica"}
        </Button>
      </form>

      <div className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-sand-dim">
          Dicas publicadas
        </h2>
        {tips.length === 0 ? (
          <p className="text-sm text-sand-dim">
            Nenhuma dica ainda. Dicas boas aumentam salvamentos e visitas.
          </p>
        ) : (
          <ul className="space-y-2">
            {tips.map((tip) => (
              <li
                key={tip.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-night-line bg-night-card p-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sand">{tip.title}</p>
                  <p className="text-sm text-sand/80">{tip.body}</p>
                </div>
                <DeleteTipButton tipId={tip.id} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function DeleteTipButton({ tipId }: { tipId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      onClick={() => startTransition(() => deleteTip(tipId).then(() => undefined))}
      disabled={pending}
      className="shrink-0 text-xs font-semibold text-coral"
    >
      {pending ? "..." : "Remover"}
    </button>
  );
}
