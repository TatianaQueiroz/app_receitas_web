// Linhas iniciais da tabela ConfigLegal.
//
// Portado de app_custo_bandejas/core/config_nutricional_seed.py — mesma
// pesquisa já confirmada contra o texto oficial em 2026-12-03 (fontes
// citadas abaixo). Generalizado para qualquer receita (não só bandejas).
//
// Fontes:
// - IN 75/2020 (texto compilado, espelho oficial):
//   https://visa.jundiai.sp.gov.br/wp-content/uploads/2024/08/IN_75_2020-requisitos-para-rotulagem-nutricional.pdf
// - RDC 429/2020 (DOU/Imprensa Nacional):
//   https://www.in.gov.br/en/web/dou/-/resolucao-de-diretoria-colegiada-rdc-n-429-de-8-de-outubro-de-2020-282070599
// - Perguntas e Respostas sobre Rotulagem Nutricional, Anvisa, 4ª edição (26/06/2024):
//   https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/alimentos/perguntas-e-respostas-arquivos/rotulagem-nutricional_2a-edicao.pdf/@@download/file
// - IN 75/2020, Anexo V (texto oficial, 81 pág.):
//   https://antigo.anvisa.gov.br/documents/10181/3882585/IN+75_2020_.pdf/7d74fe2d-e187-4136-9fa2-36a8dcfc0f8f
// - RDC 429/2020, versão oficial em inglês (Art. 3º, XII e Art. 9º, I):
//   https://www.gov.br/anvisa/en/rules-and-regulations/arquivos/rdc-429_2020.pdf/@@download/file
//
// IMPORTANTE — pendência de verificação: o briefing desta etapa cita
// "Anexos VI, XI e XII" da IN 75/2020 para arredondamento/formatação. A
// pesquisa anterior (confirmada em 2026-12-03) identificou a regra de
// arredondamento por faixa de magnitude no Anexo III. Não alteramos a
// citação sem reconferir o texto oficial — ver `arredondarValor` em
// src/lib/calculo/nutricional.ts. Responsável técnico deve confirmar a
// numeração exata do anexo antes do uso comercial.
//
// Pontos SEM base normativa encontrada (valor = null de propósito):
// - Porção de uma receita/bandeja com vários tipos de alimento misturados.
// - Layout visual exato dos Anexos IX/XII (são imagens no PDF oficial).
//
// --- Etapa 2 — pesquisa adicional (concluída em 2026-12-06) ---
//
// Fontes (texto da RDC 727/2022 e da Lei 10.674/2003):
// - Base oficial de legislação da Anvisa: https://anvisalegis.datalegis.net
// - Espelho independente, usado para conferência cruzada (texto idêntico
//   nos pontos citados abaixo): https://rdc727.tabelanutricional.com.br/
// - Lei 10.674/2003, direto no Planalto (fonte primária oficial):
//   https://www.planalto.gov.br/ccivil_03/leis/2003/l10.674.htm
//
// ATENÇÃO — o agente de pesquisa não conseguiu baixar o PDF oficial da
// RDC 727/2022 no antigo.anvisa.gov.br (bloqueado, HTTP 403) nem a página
// do Diário Oficial da União em in.gov.br (falha de conexão). A citação
// abaixo usa a base de legislação oficial da própria Anvisa, cruzada com
// uma segunda fonte independente que reproduziu o texto palavra por
// palavra nos artigos citados — confiança alta para os pontos marcados
// como tal, mas é RECOMENDADO que o responsável técnico confira o PDF do
// DOU nº 126, de 06/07/2022, Seção 1, pág. 213, antes de uso comercial.
//
// Confiança MÉDIA (recomenda-se checagem humana antes de uso comercial):
// - Se "CNPJ" aparece literalmente no Art. 29 (identificação do
//   fabricante) — as fontes não transcrevem a palavra "CNPJ" no corpo do
//   artigo, só "nome/razão social, endereço completo, país e município de
//   origem, registro do estabelecimento". O app pede CNPJ em
//   DadosEmpresa como dado de boa prática, mas isso NÃO é citado aqui como
//   exigência literal do Art. 29.
// - Se a RDC 136/2017 (antiga base da advertência de lactose) foi de fato
//   revogada pela RDC 727/2022 — tratamos a RDC 727/2022 como a norma
//   vigente por ser mais recente e abranger o mesmo tema, mas não
//   confirmamos um dispositivo revogador expresso.
// - Teor exato do Art. 7º, §2º, II (segunda hipótese de dispensa) — não
//   transcrito literalmente nas fontes consultadas; não usado neste app.
//
// IMPORTANTE sobre o Art. 7º, §2º (produto fracionado no próprio
// estabelecimento): o texto confirmado dispensa APENAS os incisos III
// (alergênicos), IV (lactose) e V (nova fórmula) — NÃO dispensa o inciso
// VII (rotulagem nutricional/tabela). O briefing desta etapa pede que,
// nesse cenário, a tabela nutricional e as declarações de alergênicos e
// lactose passem todas a ser voluntárias no app — isso é uma decisão de
// produto da empresa (ir além do mínimo legal), não uma leitura de que a
// tabela nutricional seria dispensada por lei. O Painel de Conformidade
// (ver src/lib/rotulo/conformidade.ts) deixa essa ressalva visível.

export interface LinhaConfigLegalSeed {
  chave: string;
  unidade: string | null;
  normaReferencia: string;
  valor: string | null;
}

export const LINHAS_SEED_CONFIG_LEGAL: LinhaConfigLegalSeed[] = [
  // --- Anexo II IN 75/2020 — Valores Diários de Referência (VDR) ---
  { chave: "vdr_energiaKcal", unidade: "kcal", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "2000" },
  { chave: "vdr_carboidratosG", unidade: "g", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "300" },
  {
    chave: "vdr_acucaresAdicionadosG",
    unidade: "g",
    normaReferencia: "Anexo II da IN Anvisa nº 75/2020",
    valor: "50",
  },
  { chave: "vdr_proteinaG", unidade: "g", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "50" },
  { chave: "vdr_gordurasTotaisG", unidade: "g", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "65" },
  {
    chave: "vdr_gordurasSaturadasG",
    unidade: "g",
    normaReferencia: "Anexo II da IN Anvisa nº 75/2020",
    valor: "20",
  },
  { chave: "vdr_gordurasTransG", unidade: "g", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "2" },
  { chave: "vdr_fibraG", unidade: "g", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "25" },
  { chave: "vdr_sodioMg", unidade: "mg", normaReferencia: "Anexo II da IN Anvisa nº 75/2020", valor: "2000" },
  {
    chave: "vdr_acucaresTotaisG",
    unidade: "g",
    normaReferencia: "Anexo II da IN 75/2020 — NÃO HÁ VDR para açúcares totais (confirmado)",
    valor: null,
  },

  // --- Anexo IV IN 75/2020 — Quantidades não significativas ---
  {
    chave: "naoSignificativo_energiaKcal",
    unidade: "kcal",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "4",
  },
  {
    chave: "naoSignificativo_carboidratosG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.5",
  },
  {
    chave: "naoSignificativo_acucaresTotaisG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.5",
  },
  {
    chave: "naoSignificativo_acucaresAdicionadosG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020 (depende também do Anexo XX)",
    valor: "0.5",
  },
  {
    chave: "naoSignificativo_proteinaG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.5",
  },
  {
    chave: "naoSignificativo_gordurasTotaisG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.5",
  },
  {
    chave: "naoSignificativo_gordurasSaturadasG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.1",
  },
  {
    chave: "naoSignificativo_gordurasTransG",
    unidade: "g",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "0.1",
  },
  { chave: "naoSignificativo_fibraG", unidade: "g", normaReferencia: "Anexo IV da IN Anvisa nº 75/2020", valor: "0.5" },
  {
    chave: "naoSignificativo_sodioMg",
    unidade: "mg",
    normaReferencia: "Anexo IV da IN Anvisa nº 75/2020",
    valor: "5",
  },

  // --- Anexo V IN 75/2020 — Porções por categoria (catálogo de referência) ---
  {
    chave: "porcaoCategoria_outrosQueijosSemiduros_g",
    unidade: "g",
    normaReferencia: "Anexo V (Grupo IV) da IN 75/2020 — ex.: mussarela, provolone",
    valor: "30",
  },
  {
    chave: "porcaoCategoria_embutidosFiambrePresunto_g",
    unidade: "g",
    normaReferencia: "Anexo V (Grupo V) da IN 75/2020 — ex.: salame, mortadela, lombo",
    valor: "40",
  },
  {
    chave: "porcaoCategoria_apresuntadoCornedBeef_g",
    unidade: "g",
    normaReferencia: "Anexo V (Grupo V) da IN 75/2020",
    valor: "30",
  },
  {
    chave: "porcaoBandejaMista_g",
    unidade: "g",
    normaReferencia:
      "NÃO HÁ regra na IN 75/2020 para bandeja com vários tipos de frios — responsável técnico/nutricionista deve definir e justificar",
    valor: null,
  },
  {
    chave: "porcaoCategoria_sobremesasLacteas_g",
    unidade: "g",
    normaReferencia:
      "Anexo V da IN 75/2020 — categoria 'Sobremesas lácteas' (ex.: pudim de leite condensado, mousse, na ausência de categoria mais específica)",
    valor: "120",
  },
  {
    chave: "porcaoCategoria_carnesPreparacoes_g",
    unidade: "g",
    normaReferencia:
      "Anexo V da IN 75/2020 — categoria de carnes e preparações à base de carne — responsável técnico deve confirmar o grupo exato para cada receita",
    valor: null,
  },

  // --- RDC 429/2020, Art. 3º XII e Art. 9º I — regra de "embalagem individual" ---
  {
    chave: "embalagemIndividualMultiplicadorPorcaoRef",
    unidade: "x",
    normaReferencia:
      "RDC 429/2020, Art. 3º, XII (definição) e Art. 9º, I (regra): embalagem individual = conteúdo <= 2x a porção de referência da categoria no Anexo V da IN 75/2020; nesse caso a porção declarada = conteúdo líquido total da embalagem",
    valor: "2",
  },

  // --- Anexo XV IN 75/2020 + Art. 18 RDC 429/2020 — Lupa frontal "ALTO EM" ---
  {
    chave: "lupaAcucarAdicionadoLimite100g",
    unidade: "g/100g",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (sólidos)",
    valor: "15",
  },
  {
    chave: "lupaGorduraSaturadaLimite100g",
    unidade: "g/100g",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (sólidos)",
    valor: "6",
  },
  {
    chave: "lupaSodioLimite100g",
    unidade: "mg/100g",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (sólidos)",
    valor: "600",
  },

  {
    chave: "toleranciaDiferencaPct",
    unidade: "fração",
    normaReferencia: "Definido pelo usuário (não é norma) — padrão sugerido 0.02",
    valor: "0.02",
  },

  // --- Etapa 2: lupa frontal para alimento LÍQUIDO (por 100 mL) ---
  // Valores dados diretamente no briefing desta etapa (7,5 g / 3 g / 300 mg),
  // mesma base normativa dos limites de sólido (Anexo XV da IN 75/2020 +
  // Art. 18 da RDC 429/2020, que trazem limites separados para líquidos).
  {
    chave: "lupaAcucarAdicionadoLimite100ml",
    unidade: "g/100mL",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (líquidos)",
    valor: "7.5",
  },
  {
    chave: "lupaGorduraSaturadaLimite100ml",
    unidade: "g/100mL",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (líquidos)",
    valor: "3",
  },
  {
    chave: "lupaSodioLimite100ml",
    unidade: "mg/100mL",
    normaReferencia: "Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (líquidos)",
    valor: "300",
  },

  // --- Etapa 2: "CONTÉM LACTOSE" ---
  {
    chave: "lactoseLimiteMgPor100",
    unidade: "mg/100g ou mL",
    normaReferencia:
      "Lei nº 13.305/2016 (art. 19-A do Decreto-Lei 986/1969 — base legal da obrigação) + RDC Anvisa nº 727/2022, Art. 18, caput (limite vigente): acima de 100 mg de lactose por 100 g ou mL do alimento tal como exposto à venda",
    valor: "100",
  },

  // --- Etapa 2: textos obrigatórios de alergênicos (RDC 727/2022) ---
  {
    chave: "alergenicosTextoContem",
    unidade: null,
    normaReferencia: "RDC Anvisa nº 727/2022, Art. 13, I",
    valor: "ALÉRGICOS: CONTÉM {LISTA}",
  },
  {
    chave: "alergenicosTextoDerivados",
    unidade: null,
    normaReferencia: "RDC Anvisa nº 727/2022, Art. 13, II",
    valor: "ALÉRGICOS: CONTÉM DERIVADOS DE {LISTA}",
  },
  {
    chave: "alergenicosTextoContemEDerivados",
    unidade: null,
    normaReferencia: "RDC Anvisa nº 727/2022, Art. 13, III",
    valor: "ALÉRGICOS: CONTÉM {LISTA} E DERIVADOS",
  },
  {
    chave: "alergenicosTextoPodeConter",
    unidade: null,
    normaReferencia: "RDC Anvisa nº 727/2022, Art. 14, caput",
    valor: "ALÉRGICOS: PODE CONTER {LISTA}",
  },

  // --- Etapa 2: glúten (Lei 10.674/2003) ---
  {
    chave: "gluteTextoContem",
    unidade: null,
    normaReferencia: "Lei nº 10.674/2003, Art. 1º, caput",
    valor: "CONTÉM GLÚTEN",
  },
  {
    chave: "gluteTextoNaoContem",
    unidade: null,
    normaReferencia: "Lei nº 10.674/2003, Art. 1º, caput",
    valor: "NÃO CONTÉM GLÚTEN",
  },
];
