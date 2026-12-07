"use server";

import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { invalidarReceitasPorIngrediente } from "@/lib/receitas/repositorio";
import { ALERGENICOS_OFICIAIS } from "@/lib/rotulo/constantes";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function num(formData: FormData, campo: string): number | null {
  const v = formData.get(campo);
  if (v === null || v === "") return null;
  return Number(v);
}
function str(formData: FormData, campo: string): string | null {
  const v = formData.get(campo);
  if (v === null || v === "") return null;
  return String(v);
}

export async function atualizarIngrediente(ingredienteId: string, formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const atual = await prisma.ingrediente.findUniqueOrThrow({
    where: { id: ingredienteId },
    include: { nutrientes: true },
  });

  const novoPreco = num(formData, "precoCompra");
  const dataPreco = str(formData, "dataPreco");
  const lactoseStatus = (str(formData, "lactose") ?? "NAO_CONTEM") as any;
  const gluten = (str(formData, "gluten") ?? "NAO_CONTEM") as any;
  const novosNutrientes = {
    energiaKcal: num(formData, "energiaKcal"),
    carboidratosG: num(formData, "carboidratosG"),
    acucaresTotaisG: num(formData, "acucaresTotaisG"),
    acucaresAdicionadosG: num(formData, "acucaresAdicionadosG"),
    proteinaG: num(formData, "proteinaG"),
    gordurasTotaisG: num(formData, "gordurasTotaisG"),
    gordurasSaturadasG: num(formData, "gordurasSaturadasG"),
    gordurasTransG: num(formData, "gordurasTransG"),
    fibraG: num(formData, "fibraG"),
    sodioMg: num(formData, "sodioMg"),
    lactoseMgPor100g: num(formData, "lactoseMgPor100g"),
    origem: (str(formData, "origem") ?? "MANUAL") as any,
    dataConferencia: new Date(),
  };

  const nutrientesMudaram =
    !atual.nutrientes ||
    (Object.keys(novosNutrientes) as (keyof typeof novosNutrientes)[]).some(
      (k) => k !== "dataConferencia" && k !== "origem" && String(novosNutrientes[k] ?? "") !== String((atual.nutrientes as any)?.[k] ?? ""),
    );

  const alergenicosSelecionados = ALERGENICOS_OFICIAIS.filter((a) => formData.get(`alergenico__${a}`) === "on").map(
    (a) => ({ alergenico: a, derivado: formData.get(`alergenico_derivado__${a}`) === "on" }),
  );

  await prisma.$transaction(async (tx) => {
    await tx.ingrediente.update({
      where: { id: ingredienteId },
      data: {
        nome: String(formData.get("nome")),
        categoria: str(formData, "categoria"),
        precoCompra: novoPreco ?? atual.precoCompra,
        dataPreco: dataPreco ? new Date(dataPreco) : atual.dataPreco,
        fornecedor: str(formData, "fornecedor"),
        pesoUnidadeG: num(formData, "pesoUnidadeG"),
        densidadeGPorMl: num(formData, "densidadeGPorMl"),
        fatorCorrecao: num(formData, "fatorCorrecao") ?? 1,
        perdaLimpezaPct: num(formData, "perdaLimpezaPct") ?? 0,
        lactose: lactoseStatus,
        gluten,
        nutrientes: { upsert: { create: novosNutrientes, update: novosNutrientes } },
      },
    });

    await tx.ingredienteAlergenico.deleteMany({ where: { ingredienteId } });
    if (alergenicosSelecionados.length > 0) {
      await tx.ingredienteAlergenico.createMany({
        data: alergenicosSelecionados.map((a) => ({
          ingredienteId,
          alergenico: a.alergenico,
          status: "CONTEM",
          derivado: a.derivado,
        })),
      });
    }

    if (novoPreco !== null && Number(atual.precoCompra) !== novoPreco) {
      await tx.historicoPreco.create({
        data: { ingredienteId, precoCompra: novoPreco, dataPreco: dataPreco ? new Date(dataPreco) : new Date() },
      });
      await registrarAuditoria(
        {
          usuarioId: usuario.id,
          tabela: "ingredientes",
          registroId: ingredienteId,
          acao: "editar",
          campo: "precoCompra",
          valorAntigo: String(atual.precoCompra),
          valorNovo: String(novoPreco),
        },
        tx,
      );
    }

    if (atual.nutrientes) {
      await registrarAuditoria(
        {
          usuarioId: usuario.id,
          tabela: "ingrediente_nutrientes",
          registroId: atual.nutrientes.id,
          acao: "editar",
        },
        tx,
      );
    }
  });

  // Etapa 2: preço ou nutrientes alterados invalidam a aprovação das
  // receitas (versão atual) que usam este ingrediente.
  const precoMudou = novoPreco !== null && Number(atual.precoCompra) !== novoPreco;
  if (precoMudou || nutrientesMudaram) {
    const motivo =
      precoMudou && nutrientesMudaram
        ? `Preço e dados nutricionais de "${atual.nome}" foram alterados`
        : precoMudou
          ? `Preço de "${atual.nome}" foi alterado`
          : `Dados nutricionais de "${atual.nome}" foram alterados`;
    await invalidarReceitasPorIngrediente(ingredienteId, motivo, usuario.id);
  }

  revalidatePath("/ingredientes");
  redirect("/ingredientes");
}
