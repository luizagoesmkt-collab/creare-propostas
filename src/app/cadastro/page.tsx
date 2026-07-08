import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./SignUpForm";
import { TopBar } from "@/components/ui/TopBar";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <main>
      <TopBar title="Criar conta" backHref="/" />
      <div className="space-y-5 px-4 py-6">
        <div>
          <h2 className="text-xl font-black text-sand">Partiu criar sua conta</h2>
          <p className="text-sm text-sand-dim">
            Turista descobre e avalia. Estabelecimento constrói sua vitrine.
          </p>
        </div>

        <SignUpForm />

        <p className="text-center text-sm text-sand-dim">
          Já tem conta?{" "}
          <Link href="/login" className="font-semibold text-sea-glow">
            Entrar
          </Link>
        </p>
      </div>
    </main>
  );
}
