"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Media } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/Field";

/**
 * Gestao da galeria da vitrine: upload direto ao Storage (a RLS do bucket
 * garante que o owner so escreve na pasta do proprio estabelecimento).
 */
export function MediaManager({
  establishmentId,
  coverUrl,
  initialMedia,
}: {
  establishmentId: string;
  coverUrl: string | null;
  initialMedia: Media[];
}) {
  const [media, setMedia] = useState(initialMedia);
  const [cover, setCover] = useState(coverUrl);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const upload = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const kind = file.type.startsWith("video") ? "video" : "photo";
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const path = `${establishmentId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("establishment-media")
        .upload(path, file);
      if (uploadError) throw uploadError;

      const url = supabase.storage
        .from("establishment-media")
        .getPublicUrl(path).data.publicUrl;

      const { data, error: insertError } = await supabase
        .from("media")
        .insert({
          establishment_id: establishmentId,
          kind,
          url,
          position: media.length,
        })
        .select()
        .single();
      if (insertError) throw insertError;

      setMedia((current) => [...current, data as Media]);
      router.refresh();
    } catch {
      setError("O envio falhou. Confira sua conexão e tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: Media) => {
    setError(null);
    setBusy(true);
    try {
      const { error: deleteError } = await supabase
        .from("media")
        .delete()
        .eq("id", item.id);
      if (deleteError) throw deleteError;

      // Remove tambem o arquivo do bucket (caminho depois do nome do bucket).
      const path = item.url.split("/establishment-media/")[1];
      if (path) {
        await supabase.storage.from("establishment-media").remove([path]);
      }

      setMedia((current) => current.filter((m) => m.id !== item.id));
      router.refresh();
    } catch {
      setError("Não foi possível remover agora.");
    } finally {
      setBusy(false);
    }
  };

  const setAsCover = async (item: Media) => {
    setError(null);
    setBusy(true);
    try {
      const { error: updateError } = await supabase
        .from("establishments")
        .update({ cover_url: item.url })
        .eq("id", establishmentId);
      if (updateError) throw updateError;
      setCover(item.url);
      router.refresh();
    } catch {
      setError("Não foi possível definir a capa.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sea px-4 py-2.5 text-sm font-semibold text-white">
          {busy ? "Enviando..." : "Enviar foto ou vídeo"}
        </span>
        <input
          type="file"
          accept="image/*,video/*"
          className="hidden"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }}
        />
      </label>
      <p className="text-[11px] text-sand-dim">
        Vídeos verticais (formato 9:16) ficam melhores na vitrine. A primeira
        impressão do turista é essa galeria.
      </p>

      <ErrorText>{error}</ErrorText>

      {media.length === 0 ? (
        <p className="text-sm text-sand-dim">Nenhuma mídia enviada ainda.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {media.map((item) => (
            <li
              key={item.id}
              className="overflow-hidden rounded-2xl border border-night-line bg-night-card"
            >
              <div className="relative aspect-[9/16] bg-night-soft">
                {item.kind === "video" ? (
                  <video
                    src={item.url}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt="Mídia da vitrine"
                    className="h-full w-full object-cover"
                  />
                )}
                {cover === item.url && (
                  <span className="absolute left-2 top-2 rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold text-night">
                    Capa
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-2">
                {item.kind === "photo" && cover !== item.url ? (
                  <button
                    onClick={() => void setAsCover(item)}
                    disabled={busy}
                    className="text-[11px] font-semibold text-sea-glow"
                  >
                    Usar como capa
                  </button>
                ) : (
                  <span />
                )}
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => void remove(item)}
                  className="!px-2.5 !py-1 text-[11px]"
                >
                  Remover
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
