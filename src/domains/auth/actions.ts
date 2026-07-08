"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Profile } from "@/lib/types";

function friendlyAuthError(message: string): string {
  if (message.includes("Invalid login credentials"))
    return "E-mail ou senha incorretos.";
  if (message.includes("already registered"))
    return "Este e-mail já tem cadastro. Faça login.";
  if (message.includes("at least 6"))
    return "A senha precisa ter pelo menos 6 caracteres.";
  if (message.toLowerCase().includes("fetch"))
    return "Falha de conexão. Verifique sua internet e tente de novo.";
  return "Não foi possível completar a ação. Tente novamente.";
}

export async function signUp(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();
  const role = formData.get("role") === "owner" ? "owner" : "tourist";

  if (!email || !password || !displayName) {
    return { ok: false, error: "Preencha nome, e-mail e senha." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role, display_name: displayName } },
  });

  if (error) return { ok: false, error: friendlyAuthError(error.message) };

  revalidatePath("/", "layout");
  redirect(role === "owner" ? "/painel" : "/");
}

export async function signIn(formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "") || "/";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { ok: false, error: friendlyAuthError(error.message) };

  revalidatePath("/", "layout");
  redirect(next.startsWith("/") ? next : "/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

/** Usuario logado + perfil (papel), ou null se deslogado. */
export async function getSessionProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (data as Profile) ?? null;
}
