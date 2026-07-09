"use client";

import { useMemo, useState } from "react";
import type { DailyMetricPoint } from "@/lib/types";

type MetricKey = "views" | "saves" | "routeRequests" | "itineraryAdds";

const METRICS: { key: MetricKey; label: string }[] = [
  { key: "views", label: "Visualizações" },
  { key: "saves", label: "Salvamentos" },
  { key: "routeRequests", label: "Pedidos de rota" },
  { key: "itineraryAdds", label: "Entradas em roteiro" },
];

// Cor validada para a superficie escura (banda de luminosidade, croma e
// contraste 3:1 verificados por script). Serie unica: identidade vem do
// seletor acima do grafico, nao da cor.
const SERIES_COLOR = "#2b9bd8";

const WIDTH = 320;
const HEIGHT = 120;
const PAD = { top: 10, right: 34, bottom: 18, left: 8 };

/**
 * Evolucao dos ultimos 30 dias, uma metrica por vez (chips alternam a serie).
 * Linha fina, rotulo direto apenas no ultimo ponto, grade recessiva, tabela
 * resumo abaixo como visao acessivel.
 */
export function MetricsChart({ series }: { series: DailyMetricPoint[] }) {
  const [metric, setMetric] = useState<MetricKey>("views");
  const [hover, setHover] = useState<number | null>(null);

  const values = useMemo(
    () => series.map((point) => point[metric]),
    [series, metric],
  );
  const max = Math.max(1, ...values);
  const total = values.reduce((sum, value) => sum + value, 0);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) =>
    PAD.left + (index / Math.max(1, series.length - 1)) * plotW;
  const y = (value: number) => PAD.top + plotH - (value / max) * plotH;

  const path = values
    .map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`)
    .join(" ");

  const last = values.length - 1;
  const active = hover ?? last;

  const formatDay = (iso: string) => {
    const [, month, day] = iso.split("-");
    return `${day}/${month}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {METRICS.map((option) => (
          <button
            key={option.key}
            onClick={() => setMetric(option.key)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              metric === option.key
                ? "border-sea bg-sea text-white"
                : "border-night-line bg-night-card text-sand-dim"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-night-line bg-night-card p-3">
        <p className="mb-1 text-xs text-sand-dim">
          {METRICS.find((option) => option.key === metric)?.label}, últimos 30
          dias: <span className="font-bold text-sand">{total}</span>
        </p>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full"
          role="img"
          aria-label={`Gráfico de ${METRICS.find((o) => o.key === metric)?.label} por dia nos últimos 30 dias`}
        >
          {/* grade recessiva: apenas base e topo */}
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(0)} y2={y(0)} stroke="#232a38" strokeWidth="1" />
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(max)} y2={y(max)} stroke="#232a38" strokeWidth="1" strokeDasharray="3 3" />
          <text x={WIDTH - PAD.right + 4} y={y(max) + 3} fontSize="8" fill="#b9ad97">{max}</text>
          <text x={WIDTH - PAD.right + 4} y={y(0) + 3} fontSize="8" fill="#b9ad97">0</text>

          <path d={path} fill="none" stroke={SERIES_COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

          {/* ponto ativo (hover/toque) + rotulo direto */}
          <circle cx={x(active)} cy={y(values[active])} r="3.5" fill={SERIES_COLOR} stroke="#171c27" strokeWidth="2" />
          <text
            x={Math.min(x(active), WIDTH - PAD.right - 2)}
            y={Math.max(y(values[active]) - 7, 9)}
            fontSize="9"
            fontWeight="bold"
            fill="#e8dcc8"
            textAnchor="middle"
          >
            {values[active]}
          </text>
          <text x={x(active)} y={HEIGHT - 4} fontSize="8" fill="#b9ad97" textAnchor="middle">
            {formatDay(series[active].date)}
          </text>

          {/* alvos de toque maiores que a marca */}
          {series.map((point, index) => (
            <rect
              key={point.date}
              x={x(index) - plotW / series.length / 2}
              y={0}
              width={plotW / series.length}
              height={HEIGHT}
              fill="transparent"
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
              onTouchStart={() => setHover(index)}
            />
          ))}
        </svg>
      </div>

      {/* visao em tabela (resumo semanal) para acessibilidade */}
      <details className="text-xs text-sand-dim">
        <summary className="cursor-pointer font-semibold">
          Ver dados em tabela
        </summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-[10px] uppercase tracking-wide">
              <th className="py-1 font-semibold">Semana</th>
              {METRICS.map((option) => (
                <th key={option.key} className="py-1 font-semibold">
                  {option.label.split(" ")[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3].map((week) => {
              const slice = series.slice(week * 7 + 2, week * 7 + 9);
              const sum = (key: MetricKey) =>
                slice.reduce((total_, point) => total_ + point[key], 0);
              const first = slice[0];
              const lastPoint = slice[slice.length - 1];
              if (!first || !lastPoint) return null;
              return (
                <tr key={week} className="border-t border-night-line">
                  <td className="py-1">
                    {formatDay(first.date)} a {formatDay(lastPoint.date)}
                  </td>
                  {METRICS.map((option) => (
                    <td key={option.key} className="py-1 text-sand">
                      {sum(option.key)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </div>
  );
}
