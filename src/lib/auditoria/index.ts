import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

type ClientOuTransacao = typeof prisma | Prisma.TransactionClient;

export interface RegistrarAuditoriaInput {
  usuarioId: string;
  tabela: string;
  registroId: string;
  acao: "criar" | "editar" | "restaurar" | "excluir";
  campo?: string;
  valorAntigo?: string | null;
  valorNovo?: string | null;
}

/** Registra uma linha de auditoria. Chamar sempre dentro da mesma transação
 * da escrita que está sendo auditada (preço, nutrientes, regras legais têm
 * prioridade, mas qualquer tabela pode usar isto). */
export async function registrarAuditoria(input: RegistrarAuditoriaInput, tx: ClientOuTransacao = prisma) {
  await tx.logAuditoria.create({
    data: {
      usuarioId: input.usuarioId,
      tabela: input.tabela,
      registroId: input.registroId,
      acao: input.acao,
      campo: input.campo,
      valorAntigo: input.valorAntigo ?? null,
      valorNovo: input.valorNovo ?? null,
    },
  });
}

export async function historicoDoRegistro(tabela: string, registroId: string) {
  return prisma.logAuditoria.findMany({
    where: { tabela, registroId },
    orderBy: { criadoEm: "desc" },
    include: { usuario: { select: { nome: true, email: true } } },
  });
}
