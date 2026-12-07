// Dados extraídos da Tabela Brasileira de Composição de Alimentos (TACO),
// 4ª edição ampliada e revisada (2011), NEPA/UNICAMP — uso livre com citação
// da fonte (ver nepa.unicamp.br). Fonte oficial baixada em 2026-12-07:
// https://www.nepa.unicamp.br/arquivo/uploads/taco-4a-edicao/taco-4a-edicao-2/
// (planilha oficial, aba "CMVCol taco3").
//
// REGRA DE OURO (igual ao resto do app): só itens realmente publicados na
// tabela aparecem aqui. A TACO não traz "açúcares adicionados", "gorduras
// saturadas" nem "gorduras trans" para nenhum alimento in natura — esses
// campos ficam null de propósito (não são um erro de importação: é a
// própria tabela oficial que não traz esse dado). Onde a TACO marca "Tr"
// (traço — abaixo do limite de quantificação) ou "*" (sem valor analítico
// publicado, ex.: leite fluido), o campo também fica null em vez de uma
// estimativa.
//
// Valores por 100 g de parte comestível, arredondados ao mesmo nível de
// casas decimais da publicação original.

export const FONTE_TACO = "TACO 4ª edição (2011) - NEPA/UNICAMP";

export interface ItemTaco {
  codigoTaco: string;
  nome: string;
  categoria: string;
  energiaKcal: number | null;
  proteinaG: number | null;
  gordurasTotaisG: number | null;
  carboidratosG: number | null;
  fibraG: number | null;
  sodioMg: number | null;
}

export const ITENS_TACO: ItemTaco[] = [
  { codigoTaco: "489", nome: "Ovo de galinha, inteiro, cru", categoria: "Ovos e derivados", energiaKcal: 143, proteinaG: 13.0, gordurasTotaisG: 8.9, carboidratosG: 1.6, fibraG: null, sodioMg: 167.9 },
  { codigoTaco: "488", nome: "Ovo de galinha, inteiro, cozido", categoria: "Ovos e derivados", energiaKcal: 146, proteinaG: 13.3, gordurasTotaisG: 9.5, carboidratosG: 0.6, fibraG: null, sodioMg: 145.9 },
  // Leite fluido: a TACO não publica valor analítico próprio para energia/
  // macronutrientes do leite de vaca fluido (marcado "*" na tabela,
  // remetendo à legislação) — só o sódio tem valor medido. Fica
  // deliberadamente incompleto; qualquer receita que use este item mostrará
  // a tabela como PROVISÓRIA até alguém completar com o rótulo real.
  { codigoTaco: "458", nome: "Leite de vaca, integral", categoria: "Leite e derivados", energiaKcal: null, proteinaG: null, gordurasTotaisG: null, carboidratosG: null, fibraG: null, sodioMg: 63.8 },
  { codigoTaco: "457", nome: "Leite de vaca, desnatado", categoria: "Leite e derivados", energiaKcal: null, proteinaG: null, gordurasTotaisG: null, carboidratosG: null, fibraG: null, sodioMg: 51.1 },
  { codigoTaco: "35", nome: "Farinha de trigo", categoria: "Cereais e derivados", energiaKcal: 360, proteinaG: 9.8, gordurasTotaisG: 1.4, carboidratosG: 75.1, fibraG: 2.3, sodioMg: 0.7 },
  { codigoTaco: "121", nome: "Farinha de mandioca, crua", categoria: "Cereais e derivados", energiaKcal: 361, proteinaG: 1.6, gordurasTotaisG: 0.3, carboidratosG: 87.9, fibraG: 6.4, sodioMg: 1.0 },
  { codigoTaco: "562", nome: "Feijão carioca, cru", categoria: "Leguminosas e derivados", energiaKcal: 329, proteinaG: 20.0, gordurasTotaisG: 1.3, carboidratosG: 61.2, fibraG: 18.4, sodioMg: null },
  { codigoTaco: "157", nome: "Tomate, cru", categoria: "Legumes e verduras", energiaKcal: 15, proteinaG: 1.1, gordurasTotaisG: 0.2, carboidratosG: 3.1, fibraG: 1.2, sodioMg: 1.0 },
  { codigoTaco: "107", nome: "Cebola, crua", categoria: "Legumes e verduras", energiaKcal: 39, proteinaG: 1.7, gordurasTotaisG: 0.1, carboidratosG: 8.9, fibraG: 2.2, sodioMg: 0.6 },
  { codigoTaco: "110", nome: "Cenoura, crua", categoria: "Legumes e verduras", energiaKcal: 34, proteinaG: 1.3, gordurasTotaisG: 0.2, carboidratosG: 7.7, fibraG: 3.2, sodioMg: 3.3 },
  { codigoTaco: "92", nome: "Batata inglesa, crua", categoria: "Legumes e verduras", energiaKcal: 64, proteinaG: 1.8, gordurasTotaisG: null, carboidratosG: 14.7, fibraG: 1.2, sodioMg: null },
  { codigoTaco: "182", nome: "Banana prata, crua", categoria: "Frutas e derivados", energiaKcal: 98, proteinaG: 1.3, gordurasTotaisG: 0.1, carboidratosG: 26.0, fibraG: 2.0, sodioMg: null },
  { codigoTaco: "179", nome: "Banana nanica, crua", categoria: "Frutas e derivados", energiaKcal: 92, proteinaG: 1.4, gordurasTotaisG: 0.1, carboidratosG: 23.8, fibraG: 1.9, sodioMg: null },
  { codigoTaco: "222", nome: "Maçã Fuji, com casca, crua", categoria: "Frutas e derivados", energiaKcal: 56, proteinaG: 0.3, gordurasTotaisG: null, carboidratosG: 15.2, fibraG: 1.3, sodioMg: null },
];
