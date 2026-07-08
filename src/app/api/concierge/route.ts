import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { buildSystemPrompt } from "@/domains/concierge/prompt";
import {
  ConciergeToolExecutor,
  conciergeTools,
} from "@/domains/concierge/tools";
import type { ConciergeCard } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Controle de custo: limites por conversa e por usuario por dia.
const MAX_MESSAGES_PER_CONVERSATION = 30;
const MAX_MESSAGES_PER_USER_PER_DAY = 40;
const MAX_TOOL_ITERATIONS = 6;
const MODEL = "claude-opus-4-8";

interface ConciergeResponse {
  conversationId: string;
  reply: string;
  cards: ConciergeCard[];
  itineraryCreated: { id: string; name: string } | null;
}

export async function POST(request: Request): Promise<NextResponse> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "O concierge não está configurado neste ambiente." },
      { status: 503 },
    );
  }

  let body: { conversationId?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const message = String(body.message ?? "").trim();
  if (!message || message.length > 1000) {
    return NextResponse.json(
      { error: "Escreva uma pergunta de até 1000 caracteres." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Entre na sua conta para falar com o concierge." },
      { status: 401 },
    );
  }

  // Rate limit diario por usuario
  const { data: usedToday } = await supabase.rpc("count_ai_messages_today", {
    target_user: user.id,
  });
  if ((usedToday ?? 0) >= MAX_MESSAGES_PER_USER_PER_DAY) {
    return NextResponse.json(
      {
        error:
          "Você chegou ao limite de perguntas de hoje. O concierge volta amanhã!",
      },
      { status: 429 },
    );
  }

  // Conversa: carrega historico ou cria uma nova
  let conversationId = body.conversationId ?? null;
  let history: { role: "user" | "assistant"; content: string }[] = [];

  if (conversationId) {
    const { data: messages } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at");
    if (messages === null) {
      conversationId = null;
    } else {
      history = messages as typeof history;
      if (history.length >= MAX_MESSAGES_PER_CONVERSATION * 2) {
        return NextResponse.json(
          {
            error:
              "Essa conversa ficou longa demais. Comece uma nova para continuar.",
          },
          { status: 429 },
        );
      }
    }
  }

  if (!conversationId) {
    const { data: conversation, error } = await supabase
      .from("ai_conversations")
      .insert({ user_id: user.id })
      .select()
      .single();
    if (error || !conversation) {
      return NextResponse.json(
        { error: "Não foi possível iniciar a conversa. Tente de novo." },
        { status: 500 },
      );
    }
    conversationId = conversation.id as string;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const client = new Anthropic({ apiKey, timeout: 55_000, maxRetries: 1 });
  const executor = new ConciergeToolExecutor(
    supabase,
    user.id,
    profile?.role === "tourist",
  );

  const apiMessages: Anthropic.MessageParam[] = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: message },
  ];

  let reply = "";
  try {
    // Loop agentico manual: o modelo consulta o banco via ferramentas e so
    // depois redige. Cap de iteracoes evita loops caros.
    for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 1200,
        output_config: { effort: "low" },
        system: buildSystemPrompt(),
        tools: conciergeTools,
        messages: apiMessages,
      });

      const toolUses = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
      );

      if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
        reply = response.content
          .filter((block): block is Anthropic.TextBlock => block.type === "text")
          .map((block) => block.text)
          .join("\n")
          .trim();
        break;
      }

      apiMessages.push({ role: "assistant", content: response.content });

      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        let content: string;
        let isError = false;
        try {
          content = await executor.execute(toolUse.name, toolUse.input);
        } catch {
          content = JSON.stringify({
            erro: "A consulta ao banco falhou. Diga ao usuário que houve um problema momentâneo.",
          });
          isError = true;
        }
        results.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content,
          is_error: isError,
        });
      }
      apiMessages.push({ role: "user", content: results });
    }
  } catch (error) {
    const friendly =
      error instanceof Anthropic.RateLimitError
        ? "O concierge está com muita gente agora. Tente de novo em instantes."
        : "O concierge não conseguiu responder agora. Tente novamente em instantes.";
    return NextResponse.json({ error: friendly }, { status: 502 });
  }

  if (!reply) {
    reply =
      "Me perdi por aqui e não consegui fechar a resposta. Pode perguntar de novo?";
  }

  // Cartoes: apenas slugs marcados E vindos de consultas reais ao banco.
  const cards: ConciergeCard[] = [];
  const cardsBySlug = new Map(
    [...executor.seen.values()].map((card) => [card.slug, card]),
  );
  const cleanReply = reply.replace(/\[\[([a-z0-9-]+)\]\]/g, (_match, slug) => {
    const card = cardsBySlug.get(slug);
    if (card && !cards.some((c) => c.id === card.id)) cards.push(card);
    return "";
  });

  const finalReply = cleanReply.replace(/[ \t]{2,}/g, " ").trim();

  // Persiste o turno (melhor esforco: a resposta ja foi gerada)
  await supabase.from("ai_messages").insert([
    { conversation_id: conversationId, role: "user", content: message },
    { conversation_id: conversationId, role: "assistant", content: finalReply },
  ]);

  const payload: ConciergeResponse = {
    conversationId,
    reply: finalReply,
    cards,
    itineraryCreated: executor.createdItinerary,
  };
  return NextResponse.json(payload);
}
