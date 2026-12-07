"use server";

import { exigirPerfil } from "@/lib/auth";
import {
  salvarNovaVersaoReceita,
  restaurarVersaoReceita,
  ConflitoEdicaoError,
  type DadosVersaoReceita,
} from "@/lib/receitas/repositorio";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function salvarNovaVersaoAction(receitaId: string, formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");

  const versaoBaseId = String(formData.get("versaoBaseId"));
  const ingredientes = JSON.parse(String(formData.get("ingredientesJson") ?? "[]")) as DadosVersaoReceita["ingredientes"];
  const itensExtras = JSON.parse(String(formData.get("itensExtrasJson") ?? "[]")) as {
    descricao: string;
    valor: number;
  }[];

  const dados: DadosVersaoReceita = {
    pesoFinalMedidoG: formData.get("pesoFinalMedidoG") ? Number(formData.get("pesoFinalMedidoG")) : null,
    perdaProcessoPct: formData.get("perdaProcessoPct") ? Number(formData.get("perdaProcessoPct")) : null,
    numeroPorcoesOuUnidades: formData.get("numeroPorcoesOuUnidades")
      ? Number(formData.get("numeroPorcoesOuUnidades"))
      : null,
    pesoPorcaoG: formData.get("pesoPorcaoG") ? Number(formData.get("pesoPorcaoG")) : null,
    itensExtras,
    margemLucroPct: formData.get("margemLucroPct") ? Number(formData.get("margemLucroPct")) : null,
    impostosPct: formData.get("impostosPct") ? Number(formData.get("impostosPct")) : null,
    ingredientes,
    comentarioVersao: String(formData.get("comentarioVersao") ?? ""),
  };

  try {
    await salvarNovaVersaoReceita(receitaId, versaoBaseId, dados, usuario.id);
  } catch (erro) {
    if (erro instanceof ConflitoEdicaoError) {
      redirect(`/receitas/${receitaId}?conflito=1`);
    }
    throw erro;
  }

  revalidatePath(`/receitas/${receitaId}`);
  redirect(`/receitas/${receitaId}`);
}

export async function restaurarVersaoAction(receitaId: string, versaoId: string) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  await restaurarVersaoReceita(receitaId, versaoId, usuario.id);
  revalidatePath(`/receitas/${receitaId}`);
  redirect(`/receitas/${receitaId}`);
}
