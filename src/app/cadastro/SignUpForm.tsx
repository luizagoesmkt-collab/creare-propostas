"use client";

import { useState, useTransition } from "react";
import { signUp } from "@/domains/auth/actions";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input, Label } from "@/components/ui/Field";

export function SignUpForm() {
  const [role, setRole] = useState<"tourist" | "owner">("tourist");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    formData.set("role", role);
    startTransition(async () => {
      const result = await signUp(formData);
      if (result && !result.ok) setError(result.error);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <RoleCard
          active={role === "tourist"}
          onClick={() => setRole("tourist")}
          title="Sou turista"
          description="Quero descobrir, salvar e avaliar lugares."
        />
        <RoleCard
          active={role === "owner"}
          onClick={() => setRole("owner")}
          title="Tenho um negócio"
          description="Quero criar a vitrine do meu estabelecimento."
        />
      </div>

      <div>
        <Label htmlFor="display_name">
          {role === "owner" ? "Seu nome (responsável)" : "Seu nome"}
        </Label>
        <Input id="display_name" name="display_name" required maxLength={60} />
      </div>
      <div>
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <Label htmlFor="password">Senha (mínimo 6 caracteres)</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Criando conta..." : "Criar conta"}
      </Button>
    </form>
  );
}

function RoleCard({
  active,
  onClick,
  title,
  description,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-3 text-left transition-colors ${
        active
          ? "border-sea bg-sea/15"
          : "border-night-line bg-night-card hover:border-sand-dim"
      }`}
    >
      <p className="text-sm font-bold text-sand">{title}</p>
      <p className="mt-0.5 text-xs text-sand-dim">{description}</p>
    </button>
  );
}
