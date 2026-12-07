import { describe, expect, it } from "vitest";
import { avaliarLupaFrontal } from "../../calculo/nutricional";
import { avaliarContemLactose, LactoseAusenteError } from "../lactose";
import { avaliarContemGluten, textoGluten } from "../gluten";
import { montarDeclaracaoAlergenicos } from "../alergenicos";
import { montarListaIngredientes } from "../lista-ingredientes";
import { avaliarConformidade } from "../conformidade";

const TEMPLATES = {
  contem: "ALÉRGICOS: CONTÉM {LISTA}",
  derivados: "ALÉRGICOS: CONTÉM DERIVADOS DE {LISTA}",
  contemEDerivados: "ALÉRGICOS: CONTÉM {LISTA} E DERIVADOS",
  podeConter: "ALÉRGICOS: PODE CONTER {LISTA}",
};

describe("avaliarLupaFrontal — líquidos usam limites diferentes dos sólidos", () => {
  const por100 = { acucaresAdicionadosG: 8, gordurasSaturadasG: 4, sodioMg: 400 } as any;

  it("não dispara nenhum alerta com os limites de sólido (15/6/600)", () => {
    const r = avaliarLupaFrontal(por100, { acucaresAdicionadosG: 15, gordurasSaturadasG: 6, sodioMg: 600 });
    expect(Object.values(r).some((x) => x.altoEm)).toBe(false);
  });

  it("dispara os 3 alertas com os limites de líquido (7.5/3/300)", () => {
    const r = avaliarLupaFrontal(por100, { acucaresAdicionadosG: 7.5, gordurasSaturadasG: 3, sodioMg: 300 });
    expect(r.acucaresAdicionadosG.altoEm).toBe(true);
    expect(r.gordurasSaturadasG.altoEm).toBe(true);
    expect(r.sodioMg.altoEm).toBe(true);
  });
});

describe("avaliarContemLactose", () => {
  it("bloqueia com erro claro quando falta o mg/100g de um ingrediente com lactose", () => {
    expect(() =>
      avaliarContemLactose([{ nome: "Queijo", gramasLiquidas: 100, lactoseMgPor100g: null }], 100, 100),
    ).toThrow(LactoseAusenteError);
  });

  it("não declara quando fica exatamente no limite (regra é '> 100', não '>=')", () => {
    const r = avaliarContemLactose([{ nome: "X", gramasLiquidas: 100, lactoseMgPor100g: 100 }], 100, 100);
    expect(r.contemLactose).toBe(false);
  });
});

describe("avaliarContemGluten / textoGluten", () => {
  it('"CONTÉM GLÚTEN" se qualquer ingrediente contém', () => {
    expect(avaliarContemGluten(["NAO_CONTEM", "CONTEM"])).toBe(true);
  });
  it("risco de contaminação cruzada sozinho não muda a declaração binária", () => {
    expect(avaliarContemGluten(["NAO_CONTEM", "RISCO_CONTAMINACAO_CRUZADA"])).toBe(false);
  });
  it("monta o texto certo para cada caso", () => {
    expect(textoGluten(true, "CONTÉM GLÚTEN", "NÃO CONTÉM GLÚTEN")).toBe("CONTÉM GLÚTEN");
    expect(textoGluten(false, "CONTÉM GLÚTEN", "NÃO CONTÉM GLÚTEN")).toBe("NÃO CONTÉM GLÚTEN");
  });
});

describe("montarDeclaracaoAlergenicos", () => {
  it("ingrediente NAO_CONTEM não aparece na declaração automática", () => {
    const r = montarDeclaracaoAlergenicos([{ alergenico: "Ovos", status: "NAO_CONTEM", derivado: false }], TEMPLATES);
    expect(r.textoAutomatico).toBeNull();
  });
  it("RISCO_CONTAMINACAO_CRUZADA sozinho não entra na declaração automática (é só o campo manual)", () => {
    const r = montarDeclaracaoAlergenicos(
      [{ alergenico: "Amendoim", status: "RISCO_CONTAMINACAO_CRUZADA", derivado: false }],
      TEMPLATES,
    );
    expect(r.textoAutomatico).toBeNull();
  });
});

describe("montarListaIngredientes", () => {
  it("ordena por peso decrescente", () => {
    const texto = montarListaIngredientes(
      [
        { nome: "Água", gramasLiquidas: 10 },
        { nome: "Farinha", gramasLiquidas: 100 },
        { nome: "Sal", gramasLiquidas: 2 },
      ],
      112,
    );
    expect(texto).toBe("Farinha, Água, Sal");
  });

  it("subingredientes só aparecem quando o composto é >= 25% do peso final", () => {
    const abaixo = montarListaIngredientes(
      [{ nome: "Leite condensado", gramasLiquidas: 20, subingredientes: ["leite", "açúcar"] }],
      100,
    );
    expect(abaixo).toBe("Leite condensado");

    const acima = montarListaIngredientes(
      [{ nome: "Leite condensado", gramasLiquidas: 30, subingredientes: ["leite", "açúcar"] }],
      100,
    );
    expect(acima).toBe("Leite condensado (leite, açúcar)");
  });
});

describe("avaliarConformidade", () => {
  it("tudo preenchido e EMBALADO_TERCEIROS: nada ausente, gera rótulo oficial", () => {
    const r = avaliarConformidade("EMBALADO_TERCEIROS", {
      denominacaoVenda: true,
      listaIngredientes: true,
      alergenicosOk: true,
      lactoseOk: true,
      tabelaNutricionalOk: true,
      conteudoLiquido: true,
      fabricanteInfo: true,
      lote: true,
      validade: true,
      glutenOk: true,
    });
    expect(r.podeGerarRotuloOficial).toBe(true);
    expect(r.itensAusentesObrigatorios).toEqual([]);
  });
});
