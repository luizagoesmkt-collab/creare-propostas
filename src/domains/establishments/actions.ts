"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, MOMENTS, REGIONS, WEEKDAYS } from "@/lib/constants";
import type { ActionResult, EstablishmentCategory, Moment, Region } from "@/lib/types";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function parseEstablishmentForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const region = String(formData.get("region") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim() || null;
  const whatsapp = String(formData.get("whatsapp") ?? "").trim() || null;
  const instagram =
    String(formData.get("instagram") ?? "").trim().replace(/^@/, "") || null;
  const latRaw = String(formData.get("lat") ?? "").trim();
  const lngRaw = String(formData.get("lng") ?? "").trim();
  const priceRaw = String(formData.get("price_level") ?? "").trim();

  const moments = MOMENTS.filter((m) => formData.get(`moment_${m}`) === "on");

  const opening_hours: Record<string, string> = {};
  for (const day of WEEKDAYS) {
    const value = String(formData.get(`hours_${day.key}`) ?? "").trim();
    if (value) opening_hours[day.key] = value;
  }

  return {
    name,
    category: category as EstablishmentCategory,
    region: region as Region,
    description,
    address,
    whatsapp,
    instagram,
    lat: latRaw ? Number(latRaw) : null,
    lng: lngRaw ? Number(lngRaw) : null,
    price_level: priceRaw ? Number(priceRaw) : null,
    moments: moments as Moment[],
    opening_hours,
    is_active: formData.get("is_active") === "on",
  };
}

function validate(fields: ReturnType<typeof parseEstablishmentForm>): string | null {
  if (fields.name.length < 2) return "Informe o nome do estabelecimento.";
  if (!CATEGORIES.includes(fields.category)) return "Escolha uma categoria.";
  if (!REGIONS.includes(fields.region)) return "Escolha a região.";
  if (fields.description.length < 10)
    return "Escreva uma descrição com pelo menos 10 caracteres.";
  if (
    (fields.lat !== null && Number.isNaN(fields.lat)) ||
    (fields.lng !== null && Number.isNaN(fields.lng))
  )
    return "Latitude e longitude precisam ser números (ex: -16.4497).";
  return null;
}

export async function createEstablishment(
  formData: FormData,
): Promise<ActionResult> {
  const fields = parseEstablishmentForm(formData);
  const invalid = validate(fields);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };

  const slug = `${slugify(fields.name)}-${crypto.randomUUID().slice(0, 4)}`;

  const { error } = await supabase
    .from("establishments")
    .insert({ ...fields, owner_id: user.id, slug });

  if (error) {
    return {
      ok: false,
      error:
        "Não foi possível criar o perfil. Confira se sua conta é de estabelecimento.",
    };
  }

  revalidatePath("/painel");
  revalidatePath("/");
  return { ok: true };
}

export async function updateEstablishment(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const fields = parseEstablishmentForm(formData);
  const invalid = validate(fields);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createClient();
  const { error } = await supabase
    .from("establishments")
    .update(fields)
    .eq("id", id);

  if (error) {
    return { ok: false, error: "Não foi possível salvar as alterações." };
  }

  revalidatePath("/painel");
  revalidatePath("/");
  return { ok: true };
}

export async function addTip(
  establishmentId: string,
  formData: FormData,
): Promise<ActionResult> {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (title.length < 2 || body.length < 2) {
    return { ok: false, error: "Preencha o título e o texto da dica." };
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("tips")
    .select("*", { count: "exact", head: true })
    .eq("establishment_id", establishmentId);

  const { error } = await supabase.from("tips").insert({
    establishment_id: establishmentId,
    title,
    body,
    position: count ?? 0,
  });

  if (error) return { ok: false, error: "Não foi possível publicar a dica." };

  revalidatePath("/painel/dicas");
  return { ok: true };
}

export async function deleteTip(tipId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("tips").delete().eq("id", tipId);
  if (error) return { ok: false, error: "Não foi possível remover a dica." };
  revalidatePath("/painel/dicas");
  return { ok: true };
}
