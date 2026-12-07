import { describe, expect, it } from "vitest";
import { camposBaixaConfianca, sugestaoLeituraIASchema, type SugestaoLeituraIA } from "../schema-sugestao";
import { NUTRIENTES } from "../../calculo/constantes";

function sugestaoBase(confiancaNutrientes = 0.95): SugestaoLeituraIA {
  return {
    nomeProduto: { valor: "Salame", confianca: 0.9 },
    pesoPorcaoG: { valor: 40, confianca: 0.9 },
    nutrientesPor100g: Object.fromEntries(
      NUTRIENTES.map((n) => [n, { valor: 10, confianca: confiancaNutrientes }]),
    ) as SugestaoLeituraIA["nutrientesPor100g"],
    nutrientesPorPorcao: Object.fromEntries(
      NUTRIENTES.map((n) => [n, { valor: 4, confianca: confiancaNutrientes }]),
    ) as SugestaoLeituraIA["nutrientesPorPorcao"],
    listaIngredientesTexto: { valor: "carne suína, sal", confianca: 0.9 },
    alergenicos: { valor: [], confianca: 0.9 },
    lactose: { valor: "NAO_CONTEM", confianca: 0.9 },
    gluten: { valor: "NAO_CONTEM", confianca: 0.9 },
    lactoseMgPor100g: { valor: null, confianca: 0.9 },
    codigoBarrasLido: { valor: null, confianca: 0 },
    observacoesDaLeitura: null,
  };
}

describe("schema-sugestao", () => {
  it("valida uma sugestão bem formada", () => {
    expect(() => sugestaoLeituraIASchema.parse(sugestaoBase())).not.toThrow();
  });

  it("rejeita uma sugestão com formato inesperado (saída de IA não confiável)", () => {
    expect(() => sugestaoLeituraIASchema.parse({ nomeProduto: "Salame" })).toThrow();
  });

  it("não destaca nada quando tudo tem confiança alta", () => {
    expect(camposBaixaConfianca(sugestaoBase(0.95))).toHaveLength(0);
  });

  it("destaca os nutrientes quando a confiança é baixa (Caso 4 do briefing)", () => {
    const baixos = camposBaixaConfianca(sugestaoBase(0.3));
    expect(baixos.length).toBeGreaterThan(0);
    expect(baixos).toContain("energiaKcal");
  });
});
