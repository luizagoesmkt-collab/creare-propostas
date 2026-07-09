"use client";

import { useRef, useState, useTransition } from "react";
import { createItinerary } from "@/domains/itineraries/actions";
import { Button } from "@/components/ui/Button";
import { ErrorText, Input } from "@/components/ui/Field";

export function NewItineraryForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        const formData = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await createItinerary(formData);
          if (!result.ok) setError(result.error);
          else formRef.current?.reset();
        });
      }}
      className="space-y-2"
    >
      <div className="flex gap-2">
        <Input
          name="name"
          placeholder="ex: Dia em Arraial"
          maxLength={80}
          required
        />
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? "Criando..." : "Criar roteiro"}
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
