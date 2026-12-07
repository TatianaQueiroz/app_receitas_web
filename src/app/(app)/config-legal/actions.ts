"use server";

import { exigirPerfil } from "@/lib/auth";
import { atualizarConfigLegal } from "@/lib/config-legal/repositorio";
import { invalidarTodasReceitasAprovadas } from "@/lib/receitas/repositorio";
import { revalidatePath } from "next/cache";

export async function atualizarConfigLegalAction(formData: FormData) {
  const admin = await exigirPerfil("ADMINISTRADOR");
  const chave = String(formData.get("chave"));
  const valor = formData.get("valor");
  const novoValor = valor === null || valor === "" ? null : String(valor);
  await atualizarConfigLegal(chave, novoValor, admin.id);
  // Etapa 2: alterar qualquer regra legal invalida a aprovação de TODAS as
  // receitas aprovadas — não há como saber de antemão quais dependem desta
  // chave, e o briefing pede invalidação ao alterar "regra legal".
  await invalidarTodasReceitasAprovadas(`Regra legal "${chave}" foi alterada`, admin.id);
  revalidatePath("/config-legal");
}
