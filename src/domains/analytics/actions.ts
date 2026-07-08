"use server";

import { createClient } from "@/lib/supabase/server";
import type { AnalyticsEventType, DashboardMetrics } from "@/lib/types";

/** Registra evento de forma silenciosa: analytics nunca quebra a navegacao. */
export async function logEvent(
  establishmentId: string,
  eventType: AnalyticsEventType,
): Promise<void> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("analytics_events").insert({
      establishment_id: establishmentId,
      event_type: eventType,
      user_id: user?.id ?? null,
    });
  } catch {
    // sem efeito para o usuario final
  }
}

export async function getDashboardMetrics(
  establishmentId: string,
): Promise<DashboardMetrics> {
  const supabase = await createClient();

  const countOf = async (type: AnalyticsEventType) => {
    const { count } = await supabase
      .from("analytics_events")
      .select("*", { count: "exact", head: true })
      .eq("establishment_id", establishmentId)
      .eq("event_type", type);
    return count ?? 0;
  };

  const [views, saves, routeRequests] = await Promise.all([
    countOf("view"),
    countOf("save"),
    countOf("route_request"),
  ]);

  return { views, saves, routeRequests };
}
