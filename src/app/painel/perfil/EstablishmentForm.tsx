"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CATEGORIES,
  CATEGORY_LABELS_SINGULAR,
  MOMENTS,
  MOMENT_LABELS,
  REGIONS,
  REGION_LABELS,
  WEEKDAYS,
} from "@/lib/constants";
import type { Establishment } from "@/lib/types";
import {
  createEstablishment,
  updateEstablishment,
} from "@/domains/establishments/actions";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label, Select, Textarea } from "@/components/ui/Field";

export function EstablishmentForm({
  establishment,
}: {
  establishment: Establishment | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = establishment
        ? await updateEstablishment(establishment.id, formData)
        : await createEstablishment(formData);

      if (!result.ok) {
        setError(result.error);
      } else {
        router.push("/painel");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Nome do estabelecimento</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={120}
          defaultValue={establishment?.name ?? ""}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="category">Categoria</Label>
          <Select
            id="category"
            name="category"
            required
            defaultValue={establishment?.category ?? ""}
          >
            <option value="" disabled>
              Escolha
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS_SINGULAR[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="region">Bairro ou praia</Label>
          <Select
            id="region"
            name="region"
            required
            defaultValue={establishment?.region ?? ""}
          >
            <option value="" disabled>
              Escolha
            </option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {REGION_LABELS[r]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          name="description"
          required
          minLength={10}
          maxLength={600}
          placeholder="Conte a história e o clima do lugar. Esse texto é a sua vitrine."
          defaultValue={establishment?.description ?? ""}
        />
      </div>

      <div>
        <Label>Momentos que combinam com o lugar</Label>
        <div className="grid grid-cols-2 gap-2">
          {MOMENTS.map((m) => (
            <label
              key={m}
              className="flex items-center gap-2 rounded-xl border border-night-line bg-night-card px-3 py-2 text-sm text-sand"
            >
              <input
                type="checkbox"
                name={`moment_${m}`}
                defaultChecked={establishment?.moments.includes(m)}
                className="accent-[#2d6e8e]"
              />
              {MOMENT_LABELS[m]}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="whatsapp">WhatsApp (com DDD)</Label>
          <Input
            id="whatsapp"
            name="whatsapp"
            placeholder="73999998888"
            defaultValue={establishment?.whatsapp ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="instagram">Instagram</Label>
          <Input
            id="instagram"
            name="instagram"
            placeholder="@seuperfil"
            defaultValue={establishment?.instagram ?? ""}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="address">Endereço</Label>
        <Input
          id="address"
          name="address"
          defaultValue={establishment?.address ?? ""}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="lat">Latitude</Label>
          <Input
            id="lat"
            name="lat"
            placeholder="-16.4497"
            defaultValue={establishment?.lat ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="lng">Longitude</Label>
          <Input
            id="lng"
            name="lng"
            placeholder="-39.0647"
            defaultValue={establishment?.lng ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="price_level">Faixa de preço</Label>
          <Select
            id="price_level"
            name="price_level"
            defaultValue={establishment?.price_level ?? ""}
          >
            <option value="">Sem faixa</option>
            <option value="1">$ econômico</option>
            <option value="2">$$ moderado</option>
            <option value="3">$$$ alto</option>
            <option value="4">$$$$ premium</option>
          </Select>
        </div>
      </div>

      <div>
        <Label>Horário de funcionamento (deixe vazio o dia fechado)</Label>
        <div className="space-y-2">
          {WEEKDAYS.map((day) => (
            <div key={day.key} className="flex items-center gap-2">
              <span className="w-20 text-xs text-sand-dim">{day.label}</span>
              <Input
                name={`hours_${day.key}`}
                placeholder="ex: 11h às 23h"
                defaultValue={establishment?.opening_hours?.[day.key] ?? ""}
              />
            </div>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 rounded-xl border border-night-line bg-night-card px-3 py-2.5 text-sm text-sand">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={establishment?.is_active ?? true}
          className="accent-[#2d6e8e]"
        />
        Perfil visível no guia
      </label>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={pending} className="w-full">
        {pending
          ? "Salvando..."
          : establishment
            ? "Salvar alterações"
            : "Criar vitrine"}
      </Button>

      <p className="text-center text-[11px] text-sand-dim">
        Você controla tudo da sua vitrine. A nota e o ranking são calculados
        pelas avaliações reais dos turistas e não podem ser alterados.
      </p>
    </form>
  );
}
