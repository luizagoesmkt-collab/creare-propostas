/**
 * Interpretacao best-effort dos horarios de funcionamento.
 *
 * O owner digita texto livre (ex: "11h às 23h", "22h às 4h", "Saída 9h").
 * Extraimos faixas de hora quando possivel; quando o texto nao e interpretavel,
 * devolvemos "unknown" e o concierge avisa para confirmar o horario, em vez de
 * afirmar que esta aberto ou fechado.
 */

export type OpenStatus = "open" | "closed" | "unknown";

const WEEKDAY_KEYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

interface HourRange {
  startMinutes: number;
  endMinutes: number;
}

function parseHourToken(token: string): number | null {
  const match = token.match(/^(\d{1,2})(?::|h)?(\d{2})?/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  if (hours > 24 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function parseRange(text: string): HourRange | null {
  // Cobre "11h às 23h", "11:30 as 23:00", "11 - 23h"
  const match = text
    .toLowerCase()
    .match(/(\d{1,2}(?::\d{2}|h\d{2}|h)?)\s*(?:às|as|a|-|até|ate)\s*(\d{1,2}(?::\d{2}|h\d{2}|h)?)/);
  if (!match) return null;

  const start = parseHourToken(match[1].replace("h", ":"));
  const end = parseHourToken(match[2].replace("h", ":"));
  if (start === null || end === null) return null;

  return { startMinutes: start, endMinutes: end };
}

/** Data e hora atuais no fuso de Porto Seguro (America/Bahia). */
export function nowInBahia(): { weekdayKey: string; minutes: number; label: string } {
  const formatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Bahia",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const now = new Date();
  const parts = formatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  const weekdayIndex = new Date(
    now.toLocaleString("en-US", { timeZone: "America/Bahia" }),
  ).getDay();

  return {
    weekdayKey: WEEKDAY_KEYS[weekdayIndex],
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    label: `${get("weekday")} ${get("hour")}:${get("minute")}`,
  };
}

/**
 * Status de abertura agora, dado o jsonb opening_hours ({seg: "11h às 23h", ...}).
 * Faixas que viram a noite (22h às 4h) sao tratadas: a madrugada conta como
 * continuacao do dia anterior.
 */
export function openStatusNow(
  openingHours: Record<string, string>,
): OpenStatus {
  if (Object.keys(openingHours).length === 0) return "unknown";

  const { weekdayKey, minutes } = nowInBahia();
  const todayText = openingHours[weekdayKey];
  const today = todayText ? parseRange(todayText) : null;

  if (todayText && !today) return "unknown";

  if (today) {
    if (today.endMinutes > today.startMinutes) {
      if (minutes >= today.startMinutes && minutes < today.endMinutes) {
        return "open";
      }
    } else if (minutes >= today.startMinutes) {
      // Faixa overnight iniciada hoje (ex: 22h às 4h)
      return "open";
    }
  }

  // Madrugada: faixa overnight iniciada ontem ainda pode estar aberta
  const yesterdayKey =
    WEEKDAY_KEYS[(WEEKDAY_KEYS.indexOf(weekdayKey as typeof WEEKDAY_KEYS[number]) + 6) % 7];
  const yesterdayText = openingHours[yesterdayKey];
  const yesterday = yesterdayText ? parseRange(yesterdayText) : null;
  if (
    yesterday &&
    yesterday.endMinutes < yesterday.startMinutes &&
    minutes < yesterday.endMinutes
  ) {
    return "open";
  }

  return "closed";
}

/** Texto do horario de hoje, para o concierge citar ao usuario. */
export function hoursTodayText(
  openingHours: Record<string, string>,
): string | null {
  const { weekdayKey } = nowInBahia();
  return openingHours[weekdayKey] ?? null;
}
