import Link from "next/link";

export function TopBar({
  title,
  backHref,
  action,
}: {
  title: string;
  backHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-night-line bg-night/90 px-4 py-3 backdrop-blur">
      {backHref && (
        <Link
          href={backHref}
          aria-label="Voltar"
          className="-ml-1 rounded-full p-1 text-sand-dim hover:text-sand"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      )}
      <h1 className="flex-1 truncate text-lg font-semibold text-sand">{title}</h1>
      {action}
    </header>
  );
}
