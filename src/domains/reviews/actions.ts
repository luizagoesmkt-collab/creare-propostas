"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function submitReview(
  establishmentId: string,
  establishmentSlug: string,
  formData: FormData,
): Promise<ActionResult> {
  const rating = Number(formData.get("rating"));
  const body = String(formData.get("body") ?? "").trim();
  const photoUrl = String(formData.get("photo_url") ?? "").trim() || null;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Escolha uma nota de 1 a 5 estrelas." };
  }
  if (body.length < 15) {
    return {
      ok: false,
      error: "Conte um pouco mais: a avaliação precisa de pelo menos 15 caracteres.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para avaliar." };

  // Upsert pela unique (establishment_id, author_id): o autor pode revisar a
  // propria avaliacao. O owner do estabelecimento nao passa pela RLS de escrita.
  const { error } = await supabase.from("reviews").upsert(
    {
      establishment_id: establishmentId,
      author_id: user.id,
      rating,
      body,
      photo_url: photoUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "establishment_id,author_id" },
  );

  if (error) {
    if (error.message.includes("proprio estabelecimento")) {
      return { ok: false, error: "O dono não pode avaliar o próprio lugar." };
    }
    return {
      ok: false,
      error:
        "Não foi possível enviar a avaliação. Apenas contas de turista avaliam.",
    };
  }

  revalidatePath(`/e/${establishmentSlug}`);
  revalidatePath("/");
  return { ok: true };
}
