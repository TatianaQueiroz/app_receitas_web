// Painel de Conformidade: checklist do que é obrigatório, opcional,
// pendente ou com dado ausente para o rótulo de uma versão de receita.
// O rótulo OFICIAL só pode ser gerado quando não há nenhum item "ausente"
// (regra do briefing desta etapa).

import { ITENS_OBRIGATORIOS_RDC727_ART7, type ChaveItemRotulo } from "./constantes";

export type StatusItemConformidade = "obrigatorio_ok" | "opcional_ok" | "pendente" | "ausente";

export interface ItemConformidade {
  chave: ChaveItemRotulo;
  rotulo: string;
  artigo: string;
  /** Se o item é exigível nesta receita (depende de tipoComercializacao) */
  exigivel: boolean;
  preenchido: boolean;
  status: StatusItemConformidade;
}

export interface EntradaConformidade {
  denominacaoVenda: boolean;
  listaIngredientes: boolean;
  /** Alergênicos: sempre "preenchido" se o cálculo automático não deu erro
   * (mesmo que a receita não tenha nenhum alergênico — "nenhum" é uma
   * resposta válida), ausente só quando bloqueado por dado de ingrediente
   * faltando. */
  alergenicosOk: boolean;
  lactoseOk: boolean;
  tabelaNutricionalOk: boolean;
  conteudoLiquido: boolean;
  fabricanteInfo: boolean;
  lote: boolean;
  validade: boolean;
  /** Glúten nunca fica "ausente" (status binário sempre calculável a partir
   * do cadastro, que tem padrão NAO_CONTEM) — incluído aqui só por
   * completude do checklist. */
  glutenOk: boolean;
}

export interface ResultadoConformidade {
  itens: ItemConformidade[];
  podeGerarRotuloOficial: boolean;
  itensAusentesObrigatorios: string[];
}

const PREENCHIDO_POR_CHAVE: Record<ChaveItemRotulo, keyof EntradaConformidade> = {
  denominacaoVenda: "denominacaoVenda",
  listaIngredientes: "listaIngredientes",
  alergenicos: "alergenicosOk",
  lactose: "lactoseOk",
  tabelaNutricional: "tabelaNutricionalOk",
  conteudoLiquido: "conteudoLiquido",
  fabricanteInfo: "fabricanteInfo",
  lote: "lote",
  validade: "validade",
  gluten: "glutenOk",
};

/**
 * `tipoComercializacao === "FRACIONADO_ESTABELECIMENTO"` torna voluntários
 * a tabela nutricional e as declarações de alergênicos e lactose — essa é
 * uma decisão de produto da Irmãos Kehdi (pedida no briefing desta etapa),
 * que vai ALÉM do mínimo legal: a pesquisa confirmada em 2026-12-06 achou
 * que o Art. 7º, §2º da RDC 727/2022 dispensa, nesse cenário, apenas os
 * incisos III (alergênicos) e IV (lactose) — NÃO o inciso VII (tabela
 * nutricional). Ver nota em src/lib/config-legal/seed.ts. Os demais itens
 * (lote, validade, glúten etc.) continuam obrigatórios nos dois casos.
 */
export function avaliarConformidade(
  tipoComercializacao: "EMBALADO_TERCEIROS" | "FRACIONADO_ESTABELECIMENTO",
  entrada: EntradaConformidade,
): ResultadoConformidade {
  const vol = tipoComercializacao === "FRACIONADO_ESTABELECIMENTO";
  const voluntarios: ChaveItemRotulo[] = vol ? ["tabelaNutricional", "alergenicos", "lactose"] : [];

  const itens: ItemConformidade[] = ITENS_OBRIGATORIOS_RDC727_ART7.map(({ chave, rotulo, artigo }) => {
    const exigivel = !voluntarios.includes(chave);
    const preenchido = entrada[PREENCHIDO_POR_CHAVE[chave]];
    let status: StatusItemConformidade;
    if (preenchido) status = exigivel ? "obrigatorio_ok" : "opcional_ok";
    else status = exigivel ? "ausente" : "pendente";
    return { chave, rotulo, artigo, exigivel, preenchido, status };
  });

  const itensAusentesObrigatorios = itens.filter((i) => i.status === "ausente").map((i) => i.rotulo);

  return {
    itens,
    podeGerarRotuloOficial: itensAusentesObrigatorios.length === 0,
    itensAusentesObrigatorios,
  };
}
