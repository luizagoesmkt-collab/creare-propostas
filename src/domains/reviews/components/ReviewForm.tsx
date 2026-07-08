"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { submitReview } from "@/domains/reviews/actions";
import { Button } from "@/components/ui/Button";
import { ErrorText, Textarea } from "@/components/ui/Field";
import type { Review } from "@/lib/types";

/**
 * Formulario de avaliacao: nota + texto obrigatorios, foto opcional
 * (preferencial). Visivel apenas para contas de turista.
 */
export function ReviewForm({
  establishmentId,
  slug,
  existing,
  loggedIn,
  isTourist,
}: {
  establishmentId: string;
  slug: string;
  existing: Review | null;
  loggedIn: boolean;
  isTourist: boolean;
}) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!loggedIn) {
    return (
      <p className="rounded-xl border border-night-line bg-night-card px-4 py-3 text-sm text-sand-dim">
        <Link href={`/login?next=/e/${slug}`} className="font-semibold text-sea-glow">
          Entre na sua conta
        </Link>{" "}
        para avaliar este lugar. Só quem tem conta avalia, e é isso que mantém as
        notas confiáveis.
      </p>
    );
  }

  if (!isTourist) {
    return (
      <p className="rounded-xl border border-night-line bg-night-card px-4 py-3 text-sm text-sand-dim">
        Contas de estabelecimento não avaliam. A reputação aqui é construída
        somente por turistas, e é isso que dá valor à sua nota.
      </p>
    );
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      let photoUrl = existing?.photo_url ?? "";

      if (photo) {
        try {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) throw new Error("sem sessão");

          const path = `${user.id}/${Date.now()}-${photo.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
          const { error: uploadError } = await supabase.storage
            .from("review-photos")
            .upload(path, photo, { upsert: false });
          if (uploadError) throw uploadError;

          photoUrl = supabase.storage.from("review-photos").getPublicUrl(path)
            .data.publicUrl;
        } catch {
          setError("A foto não subiu. Tente de novo ou envie sem foto.");
          return;
        }
      }

      const formData = new FormData();
      formData.set("rating", String(rating));
      formData.set("body", body);
      formData.set("photo_url", photoUrl);

      const result = await submitReview(establishmentId, slug, formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        setDone(true);
      }
    });
  };

  if (done) {
    return (
      <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
        Avaliação publicada. Obrigado por ajudar outros viajantes!
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-sand-dim">
          Sua nota
        </p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} estrelas`}
              className="p-0.5"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill={value <= rating ? "#e8dcc8" : "none"}
                stroke={value <= rating ? "#e8dcc8" : "#b9ad97"}
                strokeWidth="1.6"
              >
                <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9 2.9-6z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <Textarea
        name="body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Como foi a experiência? Conte o que outro viajante precisa saber."
        required
        minLength={15}
      />

      <div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-sand-dim">
          <span className="rounded-lg border border-night-line bg-night-card px-3 py-1.5 text-xs font-semibold">
            {photo ? "Trocar foto" : "Adicionar foto (recomendado)"}
          </span>
          {photo && <span className="truncate text-xs">{photo.name}</span>}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={pending || rating === 0}>
        {pending
          ? "Enviando..."
          : existing
            ? "Atualizar minha avaliação"
            : "Publicar avaliação"}
      </Button>
    </form>
  );
}
