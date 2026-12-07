import { describe, expect, it } from "vitest";
import { conferirProporcaoPorcao, conferirCoerenciaKcal } from "../validacoes";
import type { NutrientesPor100g } from "@/lib/calculo/constantes";

function por100g(valores: Partial<NutrientesPor100g>): NutrientesPor100g {
  const base: NutrientesPor100g = {
    energiaKcal: null,
    carboidratosG: null,
    acucaresTotaisG: null,
    acucaresAdicionadosG: null,
    proteinaG: null,
    gordurasTotaisG: null,
    gordurasSaturadasG: null,
    gordurasTransG: null,
    fibraG: null,
    sodioMg: null,
  };
  return { ...base, ...valores };
}

describe("Caso 1 do briefing da Etapa 3 — salame, 393 kcal, porção de 40g", () => {
  it("não avisa nada quando a porção é proporcional a 100g", () => {
    const valores100g = por100g({ energiaKcal: 393, proteinaG: 25, gordurasTotaisG: 31, sodioMg: 1772 });
    // 40g = 40% de 100g
    const valoresPorcao = {
      energiaKcal: 393 * 0.4,
      proteinaG: 25 * 0.4,
      gordurasTotaisG: 31 * 0.4,
      sodioMg: 1772 * 0.4,
    };
    const avisos = conferirProporcaoPorcao(valores100g, valoresPorcao, 40);
    expect(avisos).toHaveLength(0);
  });

  it("avisa quando o valor por porção não bate com o esperado para 40g", () => {
    const valores100g = por100g({ energiaKcal: 393 });
    // Rótulo com erro de digitação: porção aparece com 393 (igual ao de 100g)
    const valoresPorcao = { energiaKcal: 393 };
    const avisos = conferirProporcaoPorcao(valores100g, valoresPorcao, 40);
    expect(avisos.length).toBeGreaterThan(0);
    expect(avisos[0].mensagem).toMatch(/energ/i);
  });
});

describe("conferirCoerenciaKcal", () => {
  it("não avisa quando kcal bate com os macros (4/4/9)", () => {
    // 10g carb + 10g proteína + 10g gordura = 40+40+90 = 170 kcal
    const valores = por100g({ energiaKcal: 170, carboidratosG: 10, proteinaG: 10, gordurasTotaisG: 10 });
    expect(conferirCoerenciaKcal(valores)).toHaveLength(0);
  });

  it("avisa quando kcal declarada diverge muito do calculado", () => {
    const valores = por100g({ energiaKcal: 500, carboidratosG: 10, proteinaG: 10, gordurasTotaisG: 10 });
    const avisos = conferirCoerenciaKcal(valores);
    expect(avisos).toHaveLength(1);
    expect(avisos[0].campo).toBe("energiaKcal");
  });
});
