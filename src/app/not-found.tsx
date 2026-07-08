import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <main className="px-4 py-16">
      <EmptyState
        title="Esse lugar não existe (ainda)"
        description="O endereço que você abriu não foi encontrado."
      >
        <Link href="/" className="text-sm font-semibold text-sea-glow">
          Voltar para o ranking
        </Link>
      </EmptyState>
    </main>
  );
}
