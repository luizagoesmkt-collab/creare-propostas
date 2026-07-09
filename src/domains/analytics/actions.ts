"use server";

import { createClient } from "@/lib/supabase/server";
import type {
  AnalyticsEventType,
  DailyMetricPoint,
  DashboardMetrics,
} from "@/lib/types";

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

  const [views, saves, routeRequests, itineraryAdds] = await Promise.all([
    countOf("view"),
    countOf("save"),
    countOf("route_request"),
    countOf("itinerary_add"),
  ]);

  return { views, saves, routeRequests, itineraryAdds };
}

/**
 * Serie diaria dos ultimos 30 dias para o painel premium.
 * Sempre agregada: o owner nunca ve dados individuais de turistas.
 */
export async function getDailySeries(
  establishmentId: string,
): Promise<DailyMetricPoint[]> {
  const supabase = await createClient();
  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);

  const { data } = await supabase
    .from("analytics_events")
    .select("event_type, created_at")
    .eq("establishment_id", establishmentId)
    .gte("created_at", since.toISOString())
    .limit(10000);

  const byDay = new Map<string, DailyMetricPoint>();
  for (let i = 0; i < 30; i++) {
    const day = new Date(since);
    day.setDate(since.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    byDay.set(key, {
      date: key,
      views: 0,
      saves: 0,
      routeRequests: 0,
      itineraryAdds: 0,
    });
  }

  for (const event of data ?? []) {
    const key = String(event.created_at).slice(0, 10);
    const point = byDay.get(key);
    if (!point) continue;
    if (event.event_type === "view") point.views++;
    else if (event.event_type === "save") point.saves++;
    else if (event.event_type === "route_request") point.routeRequests++;
    else if (event.event_type === "itinerary_add") point.itineraryAdds++;
  }

  return [...byDay.values()];
}
