// Consulta opcional ao Open Food Facts por código de barras — Etapa 3.
//
// API pública, sem chave. O resultado é SEMPRE "dado colaborativo,
// confirmar": nunca é salvo automaticamente, só oferecido como sugestão na
// tela (mesmo padrão da leitura por IA).

export interface SugestaoOpenFoodFacts {
  encontrado: boolean;
  fonte: "Open Food Facts";
  codigoBarras: string;
  nomeProduto: string | null;
  quantidadeTexto: string | null;
  nutrientesPor100g: {
    energiaKcal: number | null;
    carboidratosG: number | null;
    acucaresTotaisG: number | null;
    proteinaG: number | null;
    gordurasTotaisG: number | null;
    gordurasSaturadasG: number | null;
    fibraG: number | null;
    sodioMg: number | null;
  } | null;
  listaIngredientesTexto: string | null;
  avisoAlergenicos: string | null;
}

function numOuNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Busca um produto no Open Food Facts. Nunca lança por "não encontrado" — devolve `encontrado: false`. */
export async function consultarOpenFoodFacts(codigoBarras: string): Promise<SugestaoOpenFoodFacts> {
  const resposta = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigoBarras)}.json`, {
    headers: { "User-Agent": "app-receitas-irmaos-kehdi/1.0 (uso interno)" },
  });

  if (!resposta.ok) {
    throw new Error(`Open Food Facts respondeu com erro (${resposta.status}) ao consultar ${codigoBarras}.`);
  }

  const dados = await resposta.json();
  if (dados.status !== 1 || !dados.product) {
    return {
      encontrado: false,
      fonte: "Open Food Facts",
      codigoBarras,
      nomeProduto: null,
      quantidadeTexto: null,
      nutrientesPor100g: null,
      listaIngredientesTexto: null,
      avisoAlergenicos: null,
    };
  }

  const p = dados.product;
  const n = p.nutriments ?? {};

  // Sódio no OFF normalmente vem em "sodium_100g" (g); converte para mg. Às
  // vezes só vem "salt_100g" (g de sal) — aproximação: sódio ≈ sal / 2,5,
  // marcada explicitamente para a pessoa conferir, nunca usada sem revisão.
  const sodioMg =
    numOuNull(n.sodium_100g) != null
      ? Number(n.sodium_100g) * 1000
      : numOuNull(n.salt_100g) != null
        ? (Number(n.salt_100g) * 1000) / 2.5
        : null;

  return {
    encontrado: true,
    fonte: "Open Food Facts",
    codigoBarras,
    nomeProduto: p.product_name_pt || p.product_name || null,
    quantidadeTexto: p.quantity || null,
    nutrientesPor100g: {
      energiaKcal: numOuNull(n["energy-kcal_100g"]),
      carboidratosG: numOuNull(n.carbohydrates_100g),
      acucaresTotaisG: numOuNull(n.sugars_100g),
      proteinaG: numOuNull(n.proteins_100g),
      gordurasTotaisG: numOuNull(n.fat_100g),
      gordurasSaturadasG: numOuNull(n["saturated-fat_100g"]),
      fibraG: numOuNull(n.fiber_100g),
      sodioMg,
    },
    listaIngredientesTexto: p.ingredients_text_pt || p.ingredients_text || null,
    avisoAlergenicos: Array.isArray(p.allergens_tags) && p.allergens_tags.length > 0 ? p.allergens_tags.join(", ") : null,
  };
}
