// Lista oficial de alimentos que causam alergias alimentares — Anexo III da
// RDC Anvisa nº 727/2022. Confirmada em 2026-12-06 por duas fontes
// independentes com texto idêntico (base oficial de legislação da Anvisa,
// https://anvisalegis.datalegis.net, cruzada com
// https://rdc727.tabelanutricional.com.br/). Ver observação de proveniência
// em src/lib/config-legal/seed.ts.
//
// Esta lista é fixa por norma (não é um valor "configurável" como os de
// ConfigLegal) — por isso fica como constante de código, não no banco.
export const ALERGENICOS_OFICIAIS = [
  "Trigo, centeio, cevada, aveia e suas estirpes hibridizadas",
  "Crustáceos",
  "Ovos",
  "Peixes",
  "Amendoim",
  "Soja",
  "Leites de todas as espécies de animais mamíferos",
  "Amêndoa",
  "Avelãs",
  "Castanha-de-caju",
  "Castanha-do-brasil ou castanha-do-pará",
  "Macadâmias",
  "Nozes",
  "Pecãs",
  "Pistaches",
  "Pinoli",
  "Castanhas",
  "Látex natural",
] as const;

export type AlergenicoOficial = (typeof ALERGENICOS_OFICIAIS)[number];

// RDC Anvisa nº 727/2022, Art. 7º, caput — informações obrigatórias de
// rotulagem de alimentos embalados (13 incisos). Confirmado em 2026-12-06,
// confiança alta para o caput/incisos/§§1º,3º,4º (texto idêntico em duas
// fontes independentes). Usado pelo Painel de Conformidade para montar o
// checklist — não é um valor numérico configurável, por isso fica aqui como
// referência de código, com a norma e o artigo explícitos.
export const ITENS_OBRIGATORIOS_RDC727_ART7 = [
  { chave: "denominacaoVenda", rotulo: "Denominação de venda", artigo: "RDC 727/2022, Art. 7º, I" },
  { chave: "listaIngredientes", rotulo: "Lista de ingredientes", artigo: "RDC 727/2022, Art. 7º, II e Arts. 11-12" },
  { chave: "alergenicos", rotulo: "Advertência de alergênicos", artigo: "RDC 727/2022, Art. 7º, III e Arts. 13-15" },
  { chave: "lactose", rotulo: "Advertência de lactose", artigo: "RDC 727/2022, Art. 7º, IV e Art. 18-19" },
  { chave: "tabelaNutricional", rotulo: "Rotulagem nutricional (tabela)", artigo: "RDC 727/2022, Art. 7º, VII; IN 75/2020" },
  { chave: "conteudoLiquido", rotulo: "Conteúdo líquido", artigo: "RDC 727/2022, Art. 7º, VIII; Art. 28" },
  { chave: "fabricanteInfo", rotulo: "Identificação do fabricante/origem", artigo: "RDC 727/2022, Art. 7º, IX e Art. 29" },
  { chave: "lote", rotulo: "Lote", artigo: "RDC 727/2022, Art. 7º, X e Art. 30" },
  { chave: "validade", rotulo: "Prazo de validade", artigo: "RDC 727/2022, Art. 7º, XI e Art. 31" },
  { chave: "gluten", rotulo: "Advertência de glúten", artigo: "Lei nº 10.674/2003, Art. 1º" },
] as const;

export type ChaveItemRotulo = (typeof ITENS_OBRIGATORIOS_RDC727_ART7)[number]["chave"];
