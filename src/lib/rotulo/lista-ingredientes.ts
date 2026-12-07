// Lista de ingredientes em ordem decrescente de peso — RDC Anvisa nº
// 727/2022, Art. 7º, II e Arts. 11-12 (confirmado 2026-12-06).
//
// Simplificação assumida (documentada, não escondida): um ingrediente
// composto (tem subingredientes cadastrados em IngredienteSubingrediente)
// tem seus subingredientes listados entre parênteses sempre que o composto
// participa em >= 25% do peso final do produto, conforme a regra de
// dispensa de sub-ingredientes do Art. 11 (ingrediente composto < 25% do
// alimento final dispensa a lista de sub-ingredientes, exceto aditivo com
// função tecnológica no produto final — aditivos não são tratados aqui,
// ver observação abaixo). Abaixo de 25%, os subingredientes NÃO aparecem
// (dispensados), salvo decisão do responsável técnico.

export interface IngredienteParaLista {
  nome: string;
  gramasLiquidas: number;
  subingredientes?: string[];
}

export const LIMIAR_DISPENSA_SUBINGREDIENTES_PCT = 25;

export function montarListaIngredientes(
  ingredientes: IngredienteParaLista[],
  pesoFinalG: number,
): string {
  const ordenados = [...ingredientes].sort((a, b) => b.gramasLiquidas - a.gramasLiquidas);
  return ordenados
    .map((ing) => {
      const participacaoPct = pesoFinalG > 0 ? (ing.gramasLiquidas / pesoFinalG) * 100 : 0;
      if (ing.subingredientes && ing.subingredientes.length > 0 && participacaoPct >= LIMIAR_DISPENSA_SUBINGREDIENTES_PCT) {
        return `${ing.nome} (${ing.subingredientes.join(", ")})`;
      }
      return ing.nome;
    })
    .join(", ");
}
