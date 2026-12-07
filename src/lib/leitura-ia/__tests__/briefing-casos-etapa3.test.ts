// Os 4 "CASOS DE TESTE" exigidos no briefing da Etapa 3 (fotos e leitura
// assistida de rótulos). Os casos que dependem de uma chamada real à IA de
// visão (lerRotuloComIAAction) ou de upload de arquivo não são automatizáveis
// aqui sem um ambiente configurado com ANTHROPIC_API_KEY — ver no README a
// seção "Como testar a Etapa 3" para o passo a passo manual desses.
import { describe, expect, it } from "vitest";
import { conferirProporcaoPorcao, conferirCoerenciaKcal } from "../validacoes";
import { camposBaixaConfianca, type SugestaoLeituraIA } from "../schema-sugestao";
import { validarEAN13 } from "../../codigo-barras/ean13";
import { ITENS_TACO } from "../../importacao-taco/dados-taco";
import { nutrientesAusentes } from "../../calculo/nutricional";
import type { NutrientesPor100g } from "../../calculo/constantes";

describe("Caso 1 — foto da tabela do salame (393 kcal, porção de 40g)", () => {
  it("valores por porção proporcionais a 100g não geram aviso", () => {
    const por100g: NutrientesPor100g = {
      energiaKcal: 393,
      carboidratosG: 3.5,
      acucaresTotaisG: 1.4,
      acucaresAdicionadosG: 0.2,
      proteinaG: 25,
      gordurasTotaisG: 31,
      gordurasSaturadasG: 11,
      gordurasTransG: 0,
      fibraG: 0,
      sodioMg: 1772,
    };
    const porPorcao = { energiaKcal: 393 * 0.4, proteinaG: 25 * 0.4, gordurasTotaisG: 31 * 0.4, sodioMg: 1772 * 0.4 };
    expect(conferirProporcaoPorcao(por100g, porPorcao, 40)).toHaveLength(0);
    expect(conferirCoerenciaKcal(por100g)).toHaveLength(0);
  });

  it("divergência entre porção e 100g é sinalizada (foto com erro de digitação ou de leitura)", () => {
    const por100g: NutrientesPor100g = {
      energiaKcal: 393,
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
    // Porção de 40g com o MESMO valor de energia que 100g — incoerente.
    const avisos = conferirProporcaoPorcao(por100g, { energiaKcal: 393 }, 40);
    expect(avisos.length).toBeGreaterThan(0);
  });
});

describe("Caso 2 — EAN-13", () => {
  it("7898215150138 é aceito (dígito verificador correto)", () => {
    expect(validarEAN13("7898215150138").valido).toBe(true);
  });

  it("o mesmo código com um dígito trocado é recusado", () => {
    expect(validarEAN13("7898215150148").valido).toBe(false);
  });
});

describe("Caso 3 — ingrediente importado da TACO sem açúcares adicionados", () => {
  it("toda importação da TACO sinaliza a lacuna de açúcares adicionados", () => {
    const item = ITENS_TACO[0];
    const ausentes = nutrientesAusentes({
      id: item.codigoTaco,
      nome: item.nome,
      gramasLiquidas: 100,
      retencaoNutrientesPct: 100,
      nutrientesPor100g: {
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
      },
    });
    expect(ausentes.some((a) => a.descricao.includes("Açúcares adicionados"))).toBe(true);
    // "Rótulo oficial bloqueado": mesma regra genérica testada em
    // src/lib/rotulo/__tests__/briefing-casos-etapa2.test.ts (Caso 2) —
    // qualquer nutriente obrigatório ausente bloqueia avaliarConformidade().
  });
});

describe("Caso 4 — leitura com baixa confiança não é salva sem confirmação", () => {
  it("campos com confiança baixa são destacados para revisão antes de qualquer salvamento", () => {
    const sugestaoBaixaConfianca = {
      nomeProduto: { valor: "Salame", confianca: 0.2 },
      pesoPorcaoG: { valor: 40, confianca: 0.2 },
      nutrientesPor100g: Object.fromEntries(
        ["energiaKcal", "carboidratosG", "acucaresTotaisG", "acucaresAdicionadosG", "proteinaG", "gordurasTotaisG", "gordurasSaturadasG", "gordurasTransG", "fibraG", "sodioMg"].map(
          (n) => [n, { valor: 10, confianca: 0.2 }],
        ),
      ),
      nutrientesPorPorcao: Object.fromEntries(
        ["energiaKcal", "carboidratosG", "acucaresTotaisG", "acucaresAdicionadosG", "proteinaG", "gordurasTotaisG", "gordurasSaturadasG", "gordurasTransG", "fibraG", "sodioMg"].map(
          (n) => [n, { valor: 4, confianca: 0.2 }],
        ),
      ),
      listaIngredientesTexto: { valor: "carne, sal", confianca: 0.2 },
      alergenicos: { valor: [], confianca: 0.2 },
      lactose: { valor: "NAO_CONTEM", confianca: 0.2 },
      gluten: { valor: "NAO_CONTEM", confianca: 0.2 },
      lactoseMgPor100g: { valor: null, confianca: 0.2 },
      codigoBarrasLido: { valor: null, confianca: 0 },
      observacoesDaLeitura: "Foto desfocada.",
    } as unknown as SugestaoLeituraIA;

    const baixos = camposBaixaConfianca(sugestaoBaixaConfianca);
    expect(baixos.length).toBeGreaterThan(5);
    // A escrita em IngredienteNutriente só acontece em
    // confirmarLeituraIAAction, chamada exclusivamente pelo clique explícito
    // em "Confirmar e salvar" (ver LeituraIA.tsx) — lerRotuloComIAAction
    // nunca grava nutrientes, só o log de uso em LeituraRotuloIA.
  });
});
