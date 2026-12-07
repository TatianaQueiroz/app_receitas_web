// Cálculo de custo da receita, considerando fator de correção e perdas de
// processo (seção "Custo" do briefing). Independente de banco/interface.

export interface IngredienteCusto {
  nome: string;
  gramasLiquidas: number; // quantidade usada na receita (parte comestível), em gramas
  fatorCorrecao: number; // FC = peso bruto / peso líquido (1 = sem perda de limpeza)
  precoCompra: number; // preço pago pela unidade de compra (R$)
  gramasPorUnidadeCompra: number; // quanto (em g) equivale 1 unidade de compra (ex.: 1kg = 1000g)
}

export interface ItemExtra {
  descricao: string;
  valor: number;
}

export interface IngredienteCustoDetalhado extends IngredienteCusto {
  precoPorGrama: number;
  gramasBrutasNecessarias: number;
  custoSemPerda: number; // se não houvesse perda de limpeza (FC = 1)
  custoComPerda: number; // custo real, considerando o FC
  impactoPerda: number; // custoComPerda - custoSemPerda
}

export interface ResultadoCustoReceita {
  ingredientes: IngredienteCustoDetalhado[];
  custoIngredientesSemPerda: number;
  custoIngredientesComPerda: number;
  itensExtras: ItemExtra[];
  custoItensExtras: number;
  custoTotalReceita: number;
  /** % que cada ingrediente representa no custo total (ingredientes + extras) */
  participacaoPct: Record<string, number>;
}

export function precoPorGrama(precoCompra: number, gramasPorUnidadeCompra: number): number {
  if (gramasPorUnidadeCompra <= 0) throw new Error("gramasPorUnidadeCompra deve ser maior que zero");
  return precoCompra / gramasPorUnidadeCompra;
}

/** Custo total da receita = soma de (quantidade bruta comprada × preço
 * unitário), considerando fator de correção e perdas de limpeza, + itens
 * extras (embalagem, mão de obra, gás, energia). */
export function calcularCustoReceita(
  ingredientes: IngredienteCusto[],
  itensExtras: ItemExtra[] = [],
): ResultadoCustoReceita {
  const detalhados: IngredienteCustoDetalhado[] = ingredientes.map((ing) => {
    const ppg = precoPorGrama(ing.precoCompra, ing.gramasPorUnidadeCompra);
    const gramasBrutas = ing.gramasLiquidas * ing.fatorCorrecao;
    const custoSemPerda = ing.gramasLiquidas * ppg;
    const custoComPerda = gramasBrutas * ppg;
    return {
      ...ing,
      precoPorGrama: ppg,
      gramasBrutasNecessarias: gramasBrutas,
      custoSemPerda,
      custoComPerda,
      impactoPerda: custoComPerda - custoSemPerda,
    };
  });

  const custoIngredientesSemPerda = detalhados.reduce((a, i) => a + i.custoSemPerda, 0);
  const custoIngredientesComPerda = detalhados.reduce((a, i) => a + i.custoComPerda, 0);
  const custoItensExtras = itensExtras.reduce((a, i) => a + i.valor, 0);
  const custoTotalReceita = custoIngredientesComPerda + custoItensExtras;

  const participacaoPct: Record<string, number> = {};
  for (const ing of detalhados) {
    participacaoPct[ing.nome] = custoTotalReceita > 0 ? (ing.custoComPerda / custoTotalReceita) * 100 : 0;
  }
  for (const item of itensExtras) {
    participacaoPct[item.descricao] = custoTotalReceita > 0 ? (item.valor / custoTotalReceita) * 100 : 0;
  }

  return {
    ingredientes: detalhados,
    custoIngredientesSemPerda,
    custoIngredientesComPerda,
    itensExtras,
    custoItensExtras,
    custoTotalReceita,
    participacaoPct,
  };
}

export interface ResultadoRendimento {
  pesoCruTotalG: number;
  pesoFinalG: number;
  perdaProcessoG: number;
  perdaProcessoPct: number;
}

/** Peso cru total, peso final e % de perda de processo (cocção, evaporação,
 * quebra, sobras) — sempre exibidos juntos, conforme o briefing. */
export function calcularRendimento(pesoCruTotalG: number, pesoFinalG: number): ResultadoRendimento {
  const perdaProcessoG = pesoCruTotalG - pesoFinalG;
  const perdaProcessoPct = pesoCruTotalG > 0 ? perdaProcessoG / pesoCruTotalG : 0;
  return { pesoCruTotalG, pesoFinalG, perdaProcessoG, perdaProcessoPct };
}

export interface CustoPorUnidadeResultado {
  custoPorKgProdutoFinal: number;
  custoPorUnidadeOuPorcao: number | null;
  custoPorPorcao: number | null;
}

export function calcularCustoPorUnidade(
  custoTotalReceita: number,
  pesoFinalG: number,
  numeroUnidadesOuPorcoes?: number | null,
): CustoPorUnidadeResultado {
  if (pesoFinalG <= 0) throw new Error("pesoFinalG deve ser maior que zero");
  const custoPorKgProdutoFinal = (custoTotalReceita / pesoFinalG) * 1000;
  const custoPorUnidadeOuPorcao =
    numeroUnidadesOuPorcoes && numeroUnidadesOuPorcoes > 0 ? custoTotalReceita / numeroUnidadesOuPorcoes : null;
  return {
    custoPorKgProdutoFinal,
    custoPorUnidadeOuPorcao,
    custoPorPorcao: custoPorUnidadeOuPorcao,
  };
}

export interface PrecoSugeridoResultado {
  custoBase: number;
  margemPct: number;
  impostosPct: number;
  precoSugerido: number;
}

/** Preço de venda sugerido (opcional): custo ÷ (1 - margem - impostos),
 * para que a margem e os impostos sejam sobre o preço de venda, não sobre o
 * custo (método de "markup sobre preço de venda", comum em precificação). */
export function calcularPrecoSugerido(
  custoBase: number,
  margemPct: number,
  impostosPct: number,
): PrecoSugeridoResultado {
  const divisor = 1 - margemPct / 100 - impostosPct / 100;
  if (divisor <= 0) {
    throw new Error("Margem + impostos não podem somar 100% ou mais do preço de venda");
  }
  return {
    custoBase,
    margemPct,
    impostosPct,
    precoSugerido: custoBase / divisor,
  };
}

/** Simulador: recalcula o custo da receita trocando o preço de um ingrediente
 * por um novo valor (ou variação %), sem alterar o cadastro. */
export function simularVariacaoPreco(
  ingredientes: IngredienteCusto[],
  nomeIngrediente: string,
  variacaoPct: number,
  itensExtras: ItemExtra[] = [],
): { original: ResultadoCustoReceita; simulado: ResultadoCustoReceita; diferenca: number } {
  const original = calcularCustoReceita(ingredientes, itensExtras);
  const ajustados = ingredientes.map((ing) =>
    ing.nome === nomeIngrediente ? { ...ing, precoCompra: ing.precoCompra * (1 + variacaoPct / 100) } : ing,
  );
  const simulado = calcularCustoReceita(ajustados, itensExtras);
  return { original, simulado, diferenca: simulado.custoTotalReceita - original.custoTotalReceita };
}
