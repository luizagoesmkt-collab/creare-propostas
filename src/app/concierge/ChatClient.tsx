"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ConciergeCard } from "@/lib/types";
import { RecommendationCard } from "./RecommendationCard";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  cards?: ConciergeCard[];
  itinerary?: { id: string; name: string } | null;
}

const suggestions = [
  "Tô com fome de peixe agora, onde vou?",
  "O que faço hoje à noite sem gastar muito?",
  "Chove amanhã, qual o plano B?",
  "Lugar tranquilo para ir com criança?",
];

export function ChatClient({ displayName }: { displayName: string }) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conversationId = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, pending]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || pending) return;

    setError(null);
    setInput("");
    setTurns((current) => [...current, { role: "user", text: message }]);
    setPending(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60_000);
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId.current,
          message,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = (await response.json()) as {
        conversationId?: string;
        reply?: string;
        cards?: ConciergeCard[];
        itineraryCreated?: { id: string; name: string } | null;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setError(data.error ?? "O concierge não respondeu. Tente de novo.");
        return;
      }

      conversationId.current = data.conversationId ?? conversationId.current;
      setTurns((current) => [
        ...current,
        {
          role: "assistant",
          text: data.reply as string,
          cards: data.cards,
          itinerary: data.itineraryCreated,
        },
      ]);
    } catch {
      setError(
        "Não consegui falar com o concierge (conexão ou tempo esgotado). Tente novamente.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 space-y-4 px-4 py-4">
        {turns.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-sand-dim">
              Oi, {displayName.split(" ")[0]}! Sou seu concierge em Porto Seguro.
              Me diz o que você está afim de fazer que eu te digo onde ir, com
              base nas avaliações reais dos viajantes.
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => void send(suggestion)}
                  className="rounded-full border border-night-line bg-night-card px-3 py-2 text-left text-xs text-sand hover:border-sea"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn, index) => (
          <div key={index} className="space-y-2">
            <div
              className={
                turn.role === "user"
                  ? "ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-sea px-3.5 py-2.5 text-sm text-white"
                  : "w-fit max-w-[92%] rounded-2xl rounded-bl-md border border-night-line bg-night-card px-3.5 py-2.5 text-sm leading-relaxed text-sand"
              }
            >
              {turn.text}
            </div>
            {turn.cards && turn.cards.length > 0 && (
              <div className="scroll-snap-row">
                {turn.cards.map((card) => (
                  <RecommendationCard key={card.id} card={card} />
                ))}
              </div>
            )}
            {turn.itinerary && (
              <Link
                href={`/roteiro/${turn.itinerary.id}`}
                className="inline-block rounded-xl border border-sea bg-sea/15 px-3.5 py-2 text-xs font-semibold text-sea-glow"
              >
                Roteiro salvo: {turn.itinerary.name}. Toque para abrir.
              </Link>
            )}
          </div>
        ))}

        {pending && (
          <div className="w-fit rounded-2xl rounded-bl-md border border-night-line bg-night-card px-3.5 py-2.5 text-sm text-sand-dim">
            <span className="animate-pulse">Consultando o guia...</span>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-coral/40 bg-coral/10 px-3.5 py-2.5 text-sm text-coral">
            {error}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
        className="sticky bottom-20 flex gap-2 border-t border-night-line bg-night/95 px-4 py-3 backdrop-blur"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Pergunte ao concierge..."
          maxLength={1000}
          className="flex-1 rounded-xl border border-night-line bg-night-card px-3.5 py-2.5 text-sm text-sand placeholder:text-sand-dim/60 outline-none focus:border-sea-glow"
        />
        <button
          type="submit"
          disabled={pending || input.trim().length === 0}
          aria-label="Enviar"
          className="rounded-xl bg-sea px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
