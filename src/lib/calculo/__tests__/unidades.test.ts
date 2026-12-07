import { describe, expect, it } from "vitest";
import { converterParaGramas, fatorCorrecaoDePerda, DadoAusenteError } from "../unidades";

describe("converterParaGramas", () => {
  it("converte kg, g, mL, L e unidade corretamente", () => {
    expect(converterParaGramas(2, "kg", "farinha", {})).toBe(2000);
    expect(converterParaGramas(500, "g", "farinha", {})).toBe(500);
    expect(converterParaGramas(200, "ml", "leite", { densidadeGPorMl: 1.03 })).toBeCloseTo(206, 5);
    expect(converterParaGramas(1, "l", "leite", { densidadeGPorMl: 1.03 })).toBeCloseTo(1030, 5);
    expect(converterParaGramas(3, "unidade", "ovo", { pesoUnidadeG: 50 })).toBe(150);
  });

  it("lança DadoAusenteError quando falta equivalência de unidade ou densidade", () => {
    expect(() => converterParaGramas(3, "unidade", "ovo", {})).toThrow(DadoAusenteError);
    expect(() => converterParaGramas(200, "ml", "leite", {})).toThrow(DadoAusenteError);
  });
});

describe("fatorCorrecaoDePerda", () => {
  it("calcula FC = 1 / (1 - perda%)", () => {
    expect(fatorCorrecaoDePerda(0)).toBe(1);
    expect(fatorCorrecaoDePerda(20)).toBeCloseTo(1.25, 5);
  });

  it("rejeita perdas inválidas", () => {
    expect(() => fatorCorrecaoDePerda(100)).toThrow();
    expect(() => fatorCorrecaoDePerda(-1)).toThrow();
  });
});
