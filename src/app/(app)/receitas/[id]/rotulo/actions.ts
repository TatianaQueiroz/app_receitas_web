"use server";

import { exigirPerfil } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  salvarRotuloTexto,
  salvarTipoComercializacaoETipoFisico,
  enviarParaRevisao,
  aprovarVersao,
  marcarPrecisaRevisar,
} from "@/lib/receitas/repositorio";
import { revalidatePath } from "next/cache";

async function versaoAtualDaReceita(receitaId: string) {
  const receita = await prisma.receita.findUniqueOrThrow({ where: { id: receitaId } });
  if (!receita.versaoAtualId) throw new Error("Receita sem versão atual.");
  return receita.versaoAtualId;
}

export async function salvarRotuloAction(receitaId: string, formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const versaoId = await versaoAtualDaReceita(receitaId);

  function str(campo: string): string | null {
    const v = formData.get(campo);
    return v === null || v === "" ? null : String(v);
  }

  await salvarRotuloTexto(
    versaoId,
    {
      denominacaoVenda: str("denominacaoVenda"),
      conteudoLiquido: str("conteudoLiquido"),
      fabricanteInfo: str("fabricanteInfo"),
      instrucoesConservacao: str("instrucoesConservacao"),
      instrucoesUsoPreparo: str("instrucoesUsoPreparo"),
      podeConterTexto: str("podeConterTexto"),
      lote: str("lote"),
      validade: str("validade"),
    },
    usuario.id,
  );

  await salvarTipoComercializacaoETipoFisico(
    versaoId,
    (str("tipoComercializacao") ?? "EMBALADO_TERCEIROS") as any,
    (str("tipoFisico") ?? "SOLIDO") as any,
    usuario.id,
  );

  revalidatePath(`/receitas/${receitaId}/rotulo`);
}

export async function enviarParaRevisaoAction(receitaId: string) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR", "APROVADOR");
  const versaoId = await versaoAtualDaReceita(receitaId);
  await enviarParaRevisao(versaoId, usuario.id);
  revalidatePath(`/receitas/${receitaId}/rotulo`);
  revalidatePath(`/receitas/${receitaId}`);
}

/** Só Administrador ou Aprovador podem aprovar (regra do briefing). */
export async function aprovarVersaoAction(receitaId: string) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "APROVADOR");
  const versaoId = await versaoAtualDaReceita(receitaId);
  await aprovarVersao(versaoId, usuario.id);
  revalidatePath(`/receitas/${receitaId}/rotulo`);
  revalidatePath(`/receitas/${receitaId}`);
  revalidatePath(`/receitas`);
}

export async function marcarPrecisaRevisarAction(receitaId: string, motivo: string) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "APROVADOR", "EDITOR");
  const versaoId = await versaoAtualDaReceita(receitaId);
  await marcarPrecisaRevisar(versaoId, motivo || "Marcado manualmente para revisão", usuario.id);
  revalidatePath(`/receitas/${receitaId}/rotulo`);
  revalidatePath(`/receitas/${receitaId}`);
}
