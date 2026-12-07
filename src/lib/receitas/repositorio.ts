// Repositório de receitas com histórico de versões e controle de edição
// simultânea por bloqueio OTIMISTA: quem salva por último depois de outra
// pessoa já ter salvo uma versão mais nova é bloqueado (ConflitoEdicaoError)
// em vez de sobrescrever o trabalho dela. A tela deve então mostrar a versão
// atual e pedir para o usuário reaplicar as mudanças sobre ela.

import { prisma } from "@/lib/prisma";
import { registrarAuditoria } from "@/lib/auditoria";
import type { TipoReceita } from "@prisma/client";

export class ConflitoEdicaoError extends Error {
  versaoAtualId: string;
  numeroVersaoAtual: number;
  constructor(versaoAtualId: string, numeroVersaoAtual: number) {
    super(
      `Esta receita foi alterada por outra pessoa enquanto você editava (versão atual: ${numeroVersaoAtual}). Revise as mudanças antes de salvar.`,
    );
    this.name = "ConflitoEdicaoError";
    this.versaoAtualId = versaoAtualId;
    this.numeroVersaoAtual = numeroVersaoAtual;
  }
}

export interface IngredienteReceitaInput {
  ingredienteId: string;
  quantidade: number;
  unidade: "g" | "kg" | "ml" | "l" | "unidade";
  retencaoNutrientesPct?: number;
}

export interface DadosVersaoReceita {
  pesoFinalMedidoG?: number | null;
  perdaProcessoPct?: number | null;
  numeroPorcoesOuUnidades?: number | null;
  pesoPorcaoG?: number | null;
  itensExtras?: { descricao: string; valor: number }[];
  margemLucroPct?: number | null;
  impostosPct?: number | null;
  ingredientes: IngredienteReceitaInput[];
  comentarioVersao?: string;
}

export async function criarReceita(
  nome: string,
  tipo: TipoReceita,
  dados: DadosVersaoReceita,
  criadoPorId: string,
) {
  return prisma.$transaction(async (tx) => {
    const receita = await tx.receita.create({ data: { nome, tipo } });
    const versao = await tx.receitaVersao.create({
      data: {
        receitaId: receita.id,
        numeroVersao: 1,
        criadoPorId,
        pesoFinalMedidoG: dados.pesoFinalMedidoG,
        perdaProcessoPct: dados.perdaProcessoPct,
        numeroPorcoesOuUnidades: dados.numeroPorcoesOuUnidades,
        pesoPorcaoG: dados.pesoPorcaoG,
        itensExtras: dados.itensExtras as any,
        margemLucroPct: dados.margemLucroPct,
        impostosPct: dados.impostosPct,
        comentarioVersao: dados.comentarioVersao ?? "Criação da receita",
        ingredientes: {
          create: dados.ingredientes.map((i) => ({
            ingredienteId: i.ingredienteId,
            quantidade: i.quantidade,
            unidade: i.unidade,
            retencaoNutrientesPct: i.retencaoNutrientesPct ?? 100,
          })),
        },
      },
    });
    await tx.receita.update({ where: { id: receita.id }, data: { versaoAtualId: versao.id } });
    await registrarAuditoria(
      { usuarioId: criadoPorId, tabela: "receitas", registroId: receita.id, acao: "criar" },
      tx,
    );
    return { receita, versao };
  });
}

/**
 * Salva uma nova versão da receita.
 *
 * `versaoBaseId` é o id da versão que o usuário tinha carregado na tela
 * quando começou a editar. Se a versão atual da receita no banco não for
 * mais essa (outra pessoa salvou entretanto), lança ConflitoEdicaoError.
 */
export async function salvarNovaVersaoReceita(
  receitaId: string,
  versaoBaseId: string,
  dados: DadosVersaoReceita,
  criadoPorId: string,
) {
  return prisma.$transaction(async (tx) => {
    const receita = await tx.receita.findUniqueOrThrow({
      where: { id: receitaId },
      include: { versaoAtual: true },
    });

    if (receita.versaoAtualId !== versaoBaseId) {
      throw new ConflitoEdicaoError(receita.versaoAtualId!, receita.versaoAtual!.numeroVersao);
    }

    const novoNumero = receita.versaoAtual!.numeroVersao + 1;
    const novaVersao = await tx.receitaVersao.create({
      data: {
        receitaId,
        numeroVersao: novoNumero,
        baseadoEmVersaoId: versaoBaseId,
        criadoPorId,
        pesoFinalMedidoG: dados.pesoFinalMedidoG,
        perdaProcessoPct: dados.perdaProcessoPct,
        numeroPorcoesOuUnidades: dados.numeroPorcoesOuUnidades,
        pesoPorcaoG: dados.pesoPorcaoG,
        itensExtras: dados.itensExtras as any,
        margemLucroPct: dados.margemLucroPct,
        impostosPct: dados.impostosPct,
        comentarioVersao: dados.comentarioVersao,
        ingredientes: {
          create: dados.ingredientes.map((i) => ({
            ingredienteId: i.ingredienteId,
            quantidade: i.quantidade,
            unidade: i.unidade,
            retencaoNutrientesPct: i.retencaoNutrientesPct ?? 100,
          })),
        },
      },
    });

    await tx.receita.update({ where: { id: receitaId }, data: { versaoAtualId: novaVersao.id } });
    await registrarAuditoria(
      {
        usuarioId: criadoPorId,
        tabela: "receita_versoes",
        registroId: novaVersao.id,
        acao: "editar",
        campo: "nova_versao",
        valorAntigo: String(receita.versaoAtual!.numeroVersao),
        valorNovo: String(novoNumero),
      },
      tx,
    );
    return novaVersao;
  });
}

/** Restaura uma versão anterior: cria uma NOVA versão com os mesmos dados da
 * versão escolhida (nunca apaga histórico; a restauração também fica
 * registrada no histórico, como pede o briefing). */
export async function restaurarVersaoReceita(receitaId: string, versaoParaRestaurarId: string, usuarioId: string) {
  return prisma.$transaction(async (tx) => {
    const receita = await tx.receita.findUniqueOrThrow({ where: { id: receitaId } });
    const versaoOriginal = await tx.receitaVersao.findUniqueOrThrow({
      where: { id: versaoParaRestaurarId },
      include: { ingredientes: true },
    });

    const novoNumero = (await tx.receitaVersao.count({ where: { receitaId } })) + 1;
    const novaVersao = await tx.receitaVersao.create({
      data: {
        receitaId,
        numeroVersao: novoNumero,
        baseadoEmVersaoId: receita.versaoAtualId,
        criadoPorId: usuarioId,
        pesoFinalMedidoG: versaoOriginal.pesoFinalMedidoG,
        perdaProcessoPct: versaoOriginal.perdaProcessoPct,
        numeroPorcoesOuUnidades: versaoOriginal.numeroPorcoesOuUnidades,
        pesoPorcaoG: versaoOriginal.pesoPorcaoG,
        itensExtras: versaoOriginal.itensExtras as any,
        margemLucroPct: versaoOriginal.margemLucroPct,
        impostosPct: versaoOriginal.impostosPct,
        comentarioVersao: `Restaurado da versão ${versaoOriginal.numeroVersao}`,
        ingredientes: {
          create: versaoOriginal.ingredientes.map((i) => ({
            ingredienteId: i.ingredienteId,
            quantidade: i.quantidade,
            unidade: i.unidade,
            retencaoNutrientesPct: i.retencaoNutrientesPct,
          })),
        },
      },
    });

    await tx.receita.update({ where: { id: receitaId }, data: { versaoAtualId: novaVersao.id } });
    await registrarAuditoria(
      {
        usuarioId,
        tabela: "receita_versoes",
        registroId: novaVersao.id,
        acao: "restaurar",
        valorAntigo: receita.versaoAtualId,
        valorNovo: `restaurado de v${versaoOriginal.numeroVersao}`,
      },
      tx,
    );
    return novaVersao;
  });
}

/**
 * Invalidação em cascata (regra do briefing desta etapa): alterar um
 * ingrediente (preço ou nutrientes) invalida a aprovação das receitas cuja
 * VERSÃO ATUAL o referencia e que estavam APROVADO — passam a
 * PRECISA_REVISAR. Só afeta a versão atual de cada receita (versões antigas
 * já aprovadas ficam como histórico, não são alteradas).
 */
export async function invalidarReceitasPorIngrediente(ingredienteId: string, motivo: string, usuarioId: string) {
  const versoesAfetadas = await prisma.receitaVersao.findMany({
    where: {
      statusAprovacao: "APROVADO",
      receitaComoAtual: { isNot: null },
      ingredientes: { some: { ingredienteId } },
    },
  });
  await invalidarVersoes(versoesAfetadas.map((v) => v.id), motivo, usuarioId);
}

/**
 * Alterar qualquer regra legal (ConfigLegal) invalida TODAS as versões
 * atuais aprovadas — uma regra legal (VDR, limite da lupa, limite de
 * lactose, texto de alergênicos/glúten) afeta qualquer receita, não só as
 * que usam um ingrediente específico.
 */
export async function invalidarTodasReceitasAprovadas(motivo: string, usuarioId: string) {
  const versoesAfetadas = await prisma.receitaVersao.findMany({
    where: { statusAprovacao: "APROVADO", receitaComoAtual: { isNot: null } },
  });
  await invalidarVersoes(versoesAfetadas.map((v) => v.id), motivo, usuarioId);
}

async function invalidarVersoes(versaoIds: string[], motivo: string, usuarioId: string) {
  if (versaoIds.length === 0) return;
  await prisma.$transaction(async (tx) => {
    await tx.receitaVersao.updateMany({
      where: { id: { in: versaoIds } },
      data: { statusAprovacao: "PRECISA_REVISAR", motivoRevisao: motivo },
    });
    for (const id of versaoIds) {
      await registrarAuditoria(
        {
          usuarioId,
          tabela: "receita_versoes",
          registroId: id,
          acao: "editar",
          campo: "statusAprovacao",
          valorAntigo: "APROVADO",
          valorNovo: `PRECISA_REVISAR (${motivo})`,
        },
        tx,
      );
    }
  });
}

export async function enviarParaRevisao(receitaVersaoId: string, usuarioId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.receitaVersao.update({ where: { id: receitaVersaoId }, data: { statusAprovacao: "EM_REVISAO" } });
    await registrarAuditoria(
      { usuarioId, tabela: "receita_versoes", registroId: receitaVersaoId, acao: "editar", campo: "statusAprovacao", valorNovo: "EM_REVISAO" },
      tx,
    );
  });
}

/** Só ADMINISTRADOR/APROVADOR podem chamar isto — checado na Server Action. */
export async function aprovarVersao(receitaVersaoId: string, usuarioId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.receitaVersao.update({
      where: { id: receitaVersaoId },
      data: { statusAprovacao: "APROVADO", aprovadoPorId: usuarioId, aprovadoEm: new Date(), motivoRevisao: null },
    });
    await registrarAuditoria(
      { usuarioId, tabela: "receita_versoes", registroId: receitaVersaoId, acao: "editar", campo: "statusAprovacao", valorNovo: "APROVADO" },
      tx,
    );
  });
}

export async function marcarPrecisaRevisar(receitaVersaoId: string, motivo: string, usuarioId: string) {
  await invalidarVersoes([receitaVersaoId], motivo, usuarioId);
}

export async function salvarRotuloTexto(
  receitaVersaoId: string,
  dados: {
    denominacaoVenda?: string | null;
    conteudoLiquido?: string | null;
    fabricanteInfo?: string | null;
    instrucoesConservacao?: string | null;
    instrucoesUsoPreparo?: string | null;
    podeConterTexto?: string | null;
    lote?: string | null;
    validade?: string | null;
  },
  usuarioId: string,
) {
  await prisma.$transaction(async (tx) => {
    await tx.rotuloTexto.upsert({
      where: { receitaVersaoId },
      create: { receitaVersaoId, ...dados },
      update: dados,
    });
    await registrarAuditoria(
      { usuarioId, tabela: "rotulo_textos", registroId: receitaVersaoId, acao: "editar" },
      tx,
    );
  });
}

export async function salvarTipoComercializacaoETipoFisico(
  receitaVersaoId: string,
  tipoComercializacao: "EMBALADO_TERCEIROS" | "FRACIONADO_ESTABELECIMENTO",
  tipoFisico: "SOLIDO" | "LIQUIDO",
  usuarioId: string,
) {
  await prisma.$transaction(async (tx) => {
    await tx.receitaVersao.update({ where: { id: receitaVersaoId }, data: { tipoComercializacao, tipoFisico } });
    await registrarAuditoria(
      { usuarioId, tabela: "receita_versoes", registroId: receitaVersaoId, acao: "editar", campo: "tipoComercializacao/tipoFisico" },
      tx,
    );
  });
}

export async function listarHistoricoVersoes(receitaId: string) {
  return prisma.receitaVersao.findMany({
    where: { receitaId },
    orderBy: { numeroVersao: "desc" },
    include: { criadoPor: { select: { nome: true, email: true } } },
  });
}
