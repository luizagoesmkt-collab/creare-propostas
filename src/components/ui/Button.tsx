import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary:
    "bg-sea text-white hover:bg-sea-glow active:scale-[0.98] disabled:opacity-50",
  secondary:
    "border border-night-line bg-night-card text-sand hover:border-sea disabled:opacity-50",
  ghost: "text-sand-dim hover:text-sand disabled:opacity-50",
  danger:
    "border border-coral/40 text-coral hover:bg-coral/10 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
