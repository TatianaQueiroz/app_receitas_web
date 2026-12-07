// Conversão de unidades de receita (g, kg, mL, L, unidade) para gramas.
// Nunca assume um valor de equivalência — se faltar, lança DadoAusenteError.

export class DadoAusenteError extends Error {
  campo: string;
  constructor(campo: string, mensagem: string) {
    super(mensagem);
    this.campo = campo;
    this.name = "DadoAusenteError";
  }
}

export type UnidadeReceita = "g" | "kg" | "ml" | "l" | "unidade";

export interface EquivalenciasIngrediente {
  pesoUnidadeG?: number | null; // ex.: 1 ovo = X g
  densidadeGPorMl?: number | null; // para converter mL -> g
}

/** Converte uma quantidade de receita para gramas. */
export function converterParaGramas(
  quantidade: number,
  unidade: UnidadeReceita,
  nomeIngrediente: string,
  equivalencias: EquivalenciasIngrediente,
): number {
  switch (unidade) {
    case "g":
      return quantidade;
    case "kg":
      return quantidade * 1000;
    case "unidade":
      if (equivalencias.pesoUnidadeG == null) {
        throw new DadoAusenteError(
          "pesoUnidadeG",
          `Falta cadastrar o peso de 1 unidade de "${nomeIngrediente}" (ex.: 1 ovo = X g) para converter para gramas.`,
        );
      }
      return quantidade * equivalencias.pesoUnidadeG;
    case "ml":
      if (equivalencias.densidadeGPorMl == null) {
        throw new DadoAusenteError(
          "densidadeGPorMl",
          `Falta cadastrar a densidade (g/mL) de "${nomeIngrediente}" para converter mL em gramas.`,
        );
      }
      return quantidade * equivalencias.densidadeGPorMl;
    case "l":
      if (equivalencias.densidadeGPorMl == null) {
        throw new DadoAusenteError(
          "densidadeGPorMl",
          `Falta cadastrar a densidade (g/mL) de "${nomeIngrediente}" para converter L em gramas.`,
        );
      }
      return quantidade * 1000 * equivalencias.densidadeGPorMl;
    default:
      throw new Error(`Unidade desconhecida: ${unidade}`);
  }
}

/** Fator de correção (FC = peso bruto / peso líquido) a partir de uma perda de limpeza em %. */
export function fatorCorrecaoDePerda(perdaLimpezaPct: number): number {
  if (perdaLimpezaPct < 0 || perdaLimpezaPct >= 100) {
    throw new Error("perdaLimpezaPct deve estar entre 0 e 100 (exclusivo)");
  }
  return 1 / (1 - perdaLimpezaPct / 100);
}
