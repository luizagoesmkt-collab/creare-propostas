"use client";

import { useTransition } from "react";
import { signOut } from "@/domains/auth/actions";

export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      onClick={() => startTransition(() => signOut())}
      disabled={pending}
      className="text-xs font-semibold text-sand-dim hover:text-coral"
    >
      {pending ? "Saindo..." : "Sair"}
    </button>
  );
}
