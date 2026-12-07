"use server";

import { exigirPerfil } from "@/lib/auth";
import { criarReceita, type DadosVersaoReceita } from "@/lib/receitas/repositorio";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function criarReceitaAction(formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");

  const nome = String(formData.get("nome"));
  const tipo = String(formData.get("tipo")) as "COCCAO" | "MONTAGEM";
  const itensJson = String(formData.get("ingredientesJson") ?? "[]");
  const ingredientes = JSON.parse(itensJson) as DadosVersaoReceita["ingredientes"];

  if (!nome || ingredientes.length === 0) {
    throw new Error("Nome e ao menos um ingrediente são obrigatórios.");
  }

  const extrasJson = String(formData.get("itensExtrasJson") ?? "[]");
  const itensExtras = JSON.parse(extrasJson) as { descricao: string; valor: number }[];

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
  };

  const { receita } = await criarReceita(nome, tipo, dados, usuario.id);
  revalidatePath("/receitas");
  redirect(`/receitas/${receita.id}`);
}
