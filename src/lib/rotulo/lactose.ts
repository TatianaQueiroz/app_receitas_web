// "CONTÉM LACTOSE" — RDC Anvisa nº 727/2022, Art. 18, caput (confirmado
// 2026-12-06): alimentos com lactose > 100 mg por 100 g ou mL do produto
// tal como exposto à venda. Limite vem de ConfigLegal (chave
// "lactoseLimiteMgPor100"), nunca fixo no código.

export interface IngredienteLactose {
  nome: string;
  gramasLiquidas: number;
  /** null quando lactose do ingrediente é CONTEM/RISCO mas o mg/100g não foi
   * cadastrado — bloqueia o cálculo (não assume zero). Quando o status do
   * ingrediente é NAO_CONTEM, o chamador deve passar 0 (sem exigir cadastro). */
  lactoseMgPor100g: number | null;
}

export class LactoseAusenteError extends Error {
  ingrediente: string;
  constructor(ingrediente: string) {
    super(
      `Falta cadastrar a lactose (mg/100g) do ingrediente "${ingrediente}" — necessário para decidir a advertência "CONTÉM LACTOSE".`,
    );
    this.name = "LactoseAusenteError";
    this.ingrediente = ingrediente;
  }
}

export interface ResultadoLactose {
  contemLactose: boolean;
  lactoseMgPor100gProdutoFinal: number;
  limiteMgPor100: number;
}

export function avaliarContemLactose(
  ingredientes: IngredienteLactose[],
  pesoFinalG: number,
  limiteMgPor100: number,
): ResultadoLactose {
  if (pesoFinalG <= 0) throw new Error("pesoFinalG deve ser maior que zero");

  let totalMg = 0;
  for (const ing of ingredientes) {
    if (ing.lactoseMgPor100g == null) throw new LactoseAusenteError(ing.nome);
    totalMg += (ing.lactoseMgPor100g * ing.gramasLiquidas) / 100;
  }
  const mgPor100gProdutoFinal = (totalMg / pesoFinalG) * 100;

  return {
    contemLactose: mgPor100gProdutoFinal > limiteMgPor100,
    lactoseMgPor100gProdutoFinal: mgPor100gProdutoFinal,
    limiteMgPor100,
  };
}
