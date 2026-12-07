// "CONTÉM GLÚTEN" / "NÃO CONTÉM GLÚTEN" — Lei nº 10.674/2003, Art. 1º,
// caput (confirmado direto no Planalto em 2026-12-06): obrigação binária,
// sem meio-termo. Se qualquer ingrediente da receita contém glúten, a
// receita contém glúten. Risco de contaminação cruzada não muda esta
// declaração (a lei não prevê "pode conter glúten") — fica só no campo
// manual de contaminação cruzada, junto dos alergênicos.

export type StatusGlutenIngrediente = "CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA";

export function avaliarContemGluten(statusPorIngrediente: StatusGlutenIngrediente[]): boolean {
  return statusPorIngrediente.some((s) => s === "CONTEM");
}

export function textoGluten(contemGluten: boolean, textoContem: string, textoNaoContem: string): string {
  return contemGluten ? textoContem : textoNaoContem;
}
