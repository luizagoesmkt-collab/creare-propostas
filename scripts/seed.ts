/**
 * Seed de demonstracao do Partiu Bahia.
 *
 * Cria contas de exemplo (owners e turistas), estabelecimentos, dicas e
 * avaliacoes para voce navegar no app com dados reais.
 *
 * Uso (exige a service role key, nunca exposta no frontend):
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/seed.ts
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface SeedEstablishment {
  name: string;
  slug: string;
  category: string;
  region: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  price_level: number;
  moments: string[];
  opening_hours: Record<string, string>;
  tips: { title: string; body: string }[];
}

const establishments: SeedEstablishment[] = [
  {
    name: "Moqueca da Vila",
    slug: "moqueca-da-vila",
    category: "restaurante",
    region: "arraial_dajuda",
    description:
      "Cozinha baiana de raiz na rua do Mucugê. Moqueca servida na panela de barro, feita na hora, com dendê da região.",
    address: "Rua do Mucugê, 250, Arraial d'Ajuda",
    lat: -16.4897,
    lng: -39.0653,
    price_level: 3,
    moments: ["familia"],
    opening_hours: { seg: "12h às 22h", ter: "12h às 22h", qua: "12h às 22h", qui: "12h às 22h", sex: "12h às 23h", sab: "12h às 23h", dom: "12h às 17h" },
    tips: [
      { title: "Peça a moqueca de camarão", body: "Serve duas pessoas com folga. Peça o arroz de coco junto, é o combo da casa." },
      { title: "Chegue antes das 19h", body: "Na alta temporada a fila passa de uma hora depois desse horário." },
    ],
  },
  {
    name: "Sunset Taperapuan",
    slug: "sunset-taperapuan",
    category: "beach_club",
    region: "taperapuan",
    description:
      "Beach club na areia da praia de Taperapuã. Música ao vivo no fim de tarde, drinks autorais e estrutura completa de cadeiras e guarda-sol.",
    address: "Av. Beira Mar, Praia de Taperapuã",
    lat: -16.4093,
    lng: -39.0403,
    price_level: 3,
    moments: ["por_do_sol", "familia"],
    opening_hours: { seg: "9h às 18h", ter: "9h às 18h", qua: "9h às 18h", qui: "9h às 18h", sex: "9h às 20h", sab: "9h às 20h", dom: "9h às 20h" },
    tips: [
      { title: "Sexta tem pôr do sol com saxofone", body: "O músico começa às 16h30. Reserve o lounge da frente com antecedência." },
    ],
  },
  {
    name: "Café do Quadrado",
    slug: "cafe-do-quadrado",
    category: "cafe",
    region: "trancoso",
    description:
      "Café de especialidade no Quadrado de Trancoso. Pães de fermentação natural, tapioca com queijo do sertão e o melhor coado da vila.",
    address: "Quadrado de Trancoso",
    lat: -16.5911,
    lng: -39.0936,
    price_level: 2,
    moments: ["cafe_da_manha", "familia"],
    opening_hours: { seg: "7h às 13h", ter: "7h às 13h", qua: "7h às 13h", qui: "7h às 13h", sex: "7h às 13h", sab: "7h às 14h", dom: "7h às 14h" },
    tips: [
      { title: "Vá cedo no sábado", body: "O croissant de doce de leite acaba antes das 10h." },
    ],
  },
  {
    name: "Toa Toa Night",
    slug: "toa-toa-night",
    category: "balada",
    region: "orla_norte",
    description:
      "A balada clássica da orla de Porto Seguro. Axé, luau na areia e festas temáticas na alta temporada.",
    address: "Av. Beira Mar, Orla Norte",
    lat: -16.4212,
    lng: -39.0489,
    price_level: 2,
    moments: ["balada"],
    opening_hours: { qui: "22h às 4h", sex: "22h às 5h", sab: "22h às 5h" },
    tips: [
      { title: "Compre o ingresso antecipado", body: "No site oficial sai até 40% mais barato que na porta." },
    ],
  },
  {
    name: "Passeio de Escuna Recife de Fora",
    slug: "escuna-recife-de-fora",
    category: "passeio",
    region: "centro",
    description:
      "Saída diária do cais do Centro para o parque marinho Recife de Fora. Piscinas naturais, snorkel e biólogo a bordo.",
    address: "Cais do Porto, Centro",
    lat: -16.4447,
    lng: -39.0632,
    price_level: 3,
    moments: ["familia"],
    opening_hours: { seg: "Saída 9h", ter: "Saída 9h", qua: "Saída 9h", qui: "Saída 9h", sex: "Saída 9h", sab: "Saída 9h", dom: "Saída 9h" },
    tips: [
      { title: "Confira a tábua de marés", body: "O passeio rende muito mais na maré baixa. A recepção informa os melhores dias." },
    ],
  },
  {
    name: "Bar do Mirante Caraíva",
    slug: "bar-do-mirante-caraiva",
    category: "bar",
    region: "caraiva",
    description:
      "Bar pé na areia na foz do rio Caraíva. Caipirinha de cajá, peixe na brasa e a melhor vista do fim de tarde da vila.",
    address: "Beira do rio, Caraíva",
    lat: -16.8083,
    lng: -39.1497,
    price_level: 2,
    moments: ["por_do_sol"],
    opening_hours: { seg: "11h às 22h", ter: "11h às 22h", qua: "11h às 22h", qui: "11h às 22h", sex: "11h às 23h", sab: "11h às 23h", dom: "11h às 22h" },
    tips: [
      { title: "Atravesse de canoa", body: "A travessia do rio é parte do passeio. Leve dinheiro trocado para o canoeiro." },
    ],
  },
];

const reviewsPool = [
  { rating: 5, body: "Experiência incrível, voltaria todos os dias da viagem. Atendimento nota dez e ambiente lindo." },
  { rating: 4, body: "Muito bom no geral. O movimento estava alto e demorou um pouco, mas valeu cada minuto." },
  { rating: 5, body: "Melhor lugar que conhecemos em Porto Seguro. A dica do app estava certíssima." },
  { rating: 3, body: "Bonito e bem localizado, mas achei o preço um pouco salgado para o que entrega." },
  { rating: 5, body: "Perfeito para ir com crianças, estrutura ótima e equipe atenciosa do começo ao fim." },
];

async function createUser(email: string, role: "tourist" | "owner", name: string) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: "partiu123",
    email_confirm: true,
    user_metadata: { role, display_name: name },
  });
  if (error) throw new Error(`Falha criando ${email}: ${error.message}`);
  return data.user.id;
}

async function main() {
  console.log("Criando turistas de demonstração...");
  const tourists = await Promise.all([
    createUser("turista1@demo.partiubahia.app", "tourist", "Ana Viajante"),
    createUser("turista2@demo.partiubahia.app", "tourist", "Bruno Mochileiro"),
    createUser("turista3@demo.partiubahia.app", "tourist", "Carla Praiana"),
  ]);

  for (const [index, seed] of establishments.entries()) {
    console.log(`Criando ${seed.name}...`);
    const ownerId = await createUser(
      `owner${index + 1}@demo.partiubahia.app`,
      "owner",
      `Responsável ${seed.name}`,
    );

    const { tips, ...fields } = seed;
    const { data: establishment, error } = await admin
      .from("establishments")
      .insert({ ...fields, owner_id: ownerId, verified: index < 3 })
      .select()
      .single();
    if (error) throw new Error(`Falha criando ${seed.name}: ${error.message}`);

    if (tips.length > 0) {
      await admin.from("tips").insert(
        tips.map((tip, position) => ({
          establishment_id: establishment.id,
          ...tip,
          position,
        })),
      );
    }

    // Avaliacoes variadas para o ranking ter vida.
    const reviewCount = 1 + ((index * 2) % tourists.length);
    for (let i = 0; i < reviewCount; i++) {
      const review = reviewsPool[(index + i) % reviewsPool.length];
      await admin.from("reviews").insert({
        establishment_id: establishment.id,
        author_id: tourists[i],
        ...review,
      });
    }
  }

  console.log("Configurando Fase 2 (premium e patrocinado)...");
  // Dois estabelecimentos premium (feito pela plataforma, nunca pelo owner)
  await admin
    .from("establishments")
    .update({ plan: "premium" })
    .in("slug", ["moqueca-da-vila", "sunset-taperapuan"]);

  // Um destaque patrocinado de exemplo, sempre sinalizado na interface
  const { data: sponsoredTarget } = await admin
    .from("establishments")
    .select("id")
    .eq("slug", "toa-toa-night")
    .single();
  if (sponsoredTarget) {
    await admin.from("sponsored_placements").insert([
      { establishment_id: sponsoredTarget.id, slot: "feed_top" },
      { establishment_id: sponsoredTarget.id, slot: "category_strip" },
    ]);
  }

  console.log("Fechando as posições do ranking...");
  await admin.rpc("refresh_ranking_positions");

  console.log("");
  console.log("Seed concluído. Contas de demonstração (senha: partiu123):");
  console.log("  Turista: turista1@demo.partiubahia.app");
  console.log("  Owner:   owner1@demo.partiubahia.app (Moqueca da Vila)");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
