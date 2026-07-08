import Link from "next/link";

export interface ChipOption {
  value: string;
  label: string;
}

/**
 * Fila de filtros baseada em links: cada chip liga/desliga um parametro de URL
 * preservando os demais. Funciona sem JavaScript e mantem a pagina no servidor.
 */
export function FilterChips({
  basePath,
  param,
  options,
  current,
  currentParams,
}: {
  basePath: string;
  param: string;
  options: ChipOption[];
  current?: string;
  currentParams: Record<string, string | undefined>;
}) {
  const hrefFor = (value?: string) => {
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(currentParams)) {
      if (val && key !== param) params.set(key, val);
    }
    if (value) params.set(param, value);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="scroll-snap-row px-4 py-1">
      <Link
        href={hrefFor(undefined)}
        className={chipClass(!current)}
      >
        Todos
      </Link>
      {options.map((opt) => (
        <Link
          key={opt.value}
          href={hrefFor(opt.value === current ? undefined : opt.value)}
          className={chipClass(opt.value === current)}
        >
          {opt.label}
        </Link>
      ))}
    </div>
  );
}

function chipClass(active: boolean): string {
  return `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
    active
      ? "border-sea bg-sea text-white"
      : "border-night-line bg-night-card text-sand-dim hover:text-sand"
  }`;
}
