import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { TopBar } from "@/components/ui/TopBar";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main>
      <TopBar title="Entrar" backHref="/" />
      <div className="space-y-5 px-4 py-6">
        <div>
          <h2 className="text-xl font-black text-sand">Bom te ver por aqui</h2>
          <p className="text-sm text-sand-dim">
            Entre para salvar lugares e avaliar suas experiências.
          </p>
        </div>

        <LoginForm next={next} />

        <p className="text-center text-sm text-sand-dim">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="font-semibold text-sea-glow">
            Criar conta
          </Link>
        </p>
      </div>
    </main>
  );
}
