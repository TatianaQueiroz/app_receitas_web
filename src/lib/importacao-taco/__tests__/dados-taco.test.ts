import { describe, expect, it } from "vitest";
import { ITENS_TACO } from "../dados-taco";
import { nutrientesAusentes } from "../../calculo/nutricional";
import type { NutrientesPor100g } from "../../calculo/constantes";

function paraNutrientesPor100g(item: (typeof ITENS_TACO)[number]): NutrientesPor100g {
  return {
    energiaKcal: item.energiaKcal,
    carboidratosG: item.carboidratosG,
    acucaresTotaisG: null,
    acucaresAdicionadosG: null,
    proteinaG: item.proteinaG,
    gordurasTotaisG: item.gordurasTotaisG,
    gordurasSaturadasG: null,
    gordurasTransG: null,
    fibraG: item.fibraG,
    sodioMg: item.sodioMg,
  };
}

describe("Caso 3 do briefing da Etapa 3 — ingrediente importado da TACO", () => {
  it("todo item da TACO tem pelo menos uma lacuna (açúcares adicionados nunca vem na TACO)", () => {
    for (const item of ITENS_TACO) {
      const ausentes = nutrientesAusentes({
        id: item.codigoTaco,
        nome: item.nome,
        gramasLiquidas: 100,
        retencaoNutrientesPct: 100,
        nutrientesPor100g: paraNutrientesPor100g(item),
      });
      const temAcucaresAdicionadosAusente = ausentes.some((a) => a.descricao.includes("Açúcares adicionados"));
      expect(temAcucaresAdicionadosAusente).toBe(true);
    }
  });

  it("todos os 14 itens citam a fonte e o código TACO (rastreabilidade exigida pelo briefing)", () => {
    expect(ITENS_TACO.length).toBeGreaterThanOrEqual(14);
    for (const item of ITENS_TACO) {
      expect(item.codigoTaco).toBeTruthy();
      expect(item.nome).toBeTruthy();
    }
  });

  it("nenhum valor é inventado: leite fluido fica com macronutrientes ausentes (TACO não publica valor analítico)", () => {
    const leite = ITENS_TACO.find((i) => i.nome === "Leite de vaca, integral")!;
    expect(leite.energiaKcal).toBeNull();
    expect(leite.sodioMg).not.toBeNull();
  });
});
