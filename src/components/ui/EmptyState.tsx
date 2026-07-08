export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-night-line px-6 py-10 text-center">
      <p className="text-base font-semibold text-sand">{title}</p>
      {description && <p className="text-sm text-sand-dim">{description}</p>}
      {children}
    </div>
  );
}
