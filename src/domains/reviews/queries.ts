import { createClient } from "@/lib/supabase/server";
import type { Review, ReviewWithAuthor } from "@/lib/types";

export async function listByEstablishment(
  establishmentId: string,
): Promise<ReviewWithAuthor[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("*, profiles(display_name, avatar_url)")
    .eq("establishment_id", establishmentId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data as ReviewWithAuthor[]) ?? [];
}

export async function getMyReview(
  establishmentId: string,
): Promise<Review | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("reviews")
    .select("*")
    .eq("establishment_id", establishmentId)
    .eq("author_id", user.id)
    .maybeSingle();

  return (data as Review) ?? null;
}
