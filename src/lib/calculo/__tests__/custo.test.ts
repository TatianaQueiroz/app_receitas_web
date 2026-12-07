import { describe, expect, it } from "vitest";
import { calcularCustoReceita, calcularCustoPorUnidade, calcularPrecoSugerido, simularVariacaoPreco } from "../custo";

describe("calcularCustoReceita", () => {
  it("aplica o fator de correção ao custo (compra mais do que o líquido usado)", () => {
    const resultado = calcularCustoReceita([
      { nome: "cenoura", gramasLiquidas: 100, fatorCorrecao: 1.25, precoCompra: 4, gramasPorUnidadeCompra: 1000 },
    ]);
    // precoPorGrama = 4/1000 = 0.004; bruto = 100*1.25=125g; custo = 0.5
    expect(resultado.custoIngredientesComPerda).toBeCloseTo(0.5, 5);
    expect(resultado.custoIngredientesSemPerda).toBeCloseTo(0.4, 5);
    expect(resultado.ingredientes[0].impactoPerda).toBeCloseTo(0.1, 5);
  });

  it("soma itens extras ao custo total e calcula participação %", () => {
    const resultado = calcularCustoReceita(
      [{ nome: "leite", gramasLiquidas: 1000, fatorCorrecao: 1, precoCompra: 5, gramasPorUnidadeCompra: 1000 }],
      [{ descricao: "embalagem", valor: 2 }],
    );
    expect(resultado.custoTotalReceita).toBeCloseTo(7, 5);
    expect(resultado.participacaoPct["leite"]).toBeCloseTo((5 / 7) * 100, 5);
    expect(resultado.participacaoPct["embalagem"]).toBeCloseTo((2 / 7) * 100, 5);
  });
});

describe("calcularCustoPorUnidade", () => {
  it("calcula custo por kg, por unidade e por porção", () => {
    const r = calcularCustoPorUnidade(50, 2000, 10);
    expect(r.custoPorKgProdutoFinal).toBeCloseTo(25, 5);
    expect(r.custoPorUnidadeOuPorcao).toBeCloseTo(5, 5);
  });
});

describe("calcularPrecoSugerido", () => {
  it("aplica margem e impostos sobre o preço de venda", () => {
    const r = calcularPrecoSugerido(10, 20, 10); // divisor = 1 - 0.2 - 0.1 = 0.7
    expect(r.precoSugerido).toBeCloseTo(10 / 0.7, 5);
  });

  it("rejeita margem + impostos >= 100%", () => {
    expect(() => calcularPrecoSugerido(10, 60, 50)).toThrow();
  });
});

describe("simularVariacaoPreco", () => {
  it("recalcula o custo total com a variação, sem alterar o original", () => {
    const ingredientes = [
      { nome: "leite condensado", gramasLiquidas: 395, fatorCorrecao: 1, precoCompra: 6, gramasPorUnidadeCompra: 395 },
    ];
    const { original, simulado, diferenca } = simularVariacaoPreco(ingredientes, "leite condensado", 10);
    expect(original.custoTotalReceita).toBeCloseTo(6, 5);
    expect(simulado.custoTotalReceita).toBeCloseTo(6.6, 5);
    expect(diferenca).toBeCloseTo(0.6, 5);
  });
});
