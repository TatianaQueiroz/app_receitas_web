"use server";

import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { validarEAN13 } from "@/lib/codigo-barras/ean13";
import { importarIngredientesTaco } from "@/lib/importacao-taco/importar";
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

export async function criarIngrediente(formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");

  const nome = String(formData.get("nome"));
  const precoCompra = num(formData, "precoCompra");
  const dataPreco = str(formData, "dataPreco");
  if (!nome || precoCompra === null || !dataPreco) {
    throw new Error("Nome, preço de compra e data do preço são obrigatórios.");
  }

  const codigoBarrasInformado = str(formData, "codigoBarras");
  let codigoBarras: string | null = null;
  if (codigoBarrasInformado) {
    const validacao = validarEAN13(codigoBarrasInformado);
    if (!validacao.valido) {
      throw new Error(`Código de barras inválido: ${validacao.motivo}`);
    }
    codigoBarras = validacao.codigoNormalizado;
  }

  const ingrediente = await prisma.ingrediente.create({
    data: {
      nome,
      categoria: str(formData, "categoria"),
      unidadeCompra: String(formData.get("unidadeCompra")) as any,
      precoCompra,
      dataPreco: new Date(dataPreco),
      fornecedor: str(formData, "fornecedor"),
      codigoBarras,
      pesoUnidadeG: num(formData, "pesoUnidadeG"),
      densidadeGPorMl: num(formData, "densidadeGPorMl"),
      fatorCorrecao: num(formData, "fatorCorrecao") ?? 1,
      perdaLimpezaPct: num(formData, "perdaLimpezaPct") ?? 0,
      lactose: (str(formData, "lactose") ?? "NAO_CONTEM") as any,
      gluten: (str(formData, "gluten") ?? "NAO_CONTEM") as any,
      nutrientes: {
        create: {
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
          origem: (str(formData, "origem") ?? "MANUAL") as any,
          dataConferencia: new Date(),
        },
      },
      historicoPrecos: { create: { precoCompra, dataPreco: new Date(dataPreco) } },
    },
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    tabela: "ingredientes",
    registroId: ingrediente.id,
    acao: "criar",
  });

  revalidatePath("/ingredientes");
  redirect("/ingredientes");
}

export async function atualizarPrecoIngrediente(ingredienteId: string, novoPreco: number, dataPreco: Date) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const atual = await prisma.ingrediente.findUniqueOrThrow({ where: { id: ingredienteId } });

  await prisma.$transaction([
    prisma.ingrediente.update({
      where: { id: ingredienteId },
      data: { precoCompra: novoPreco, dataPreco },
    }),
    prisma.historicoPreco.create({
      data: { ingredienteId, precoCompra: novoPreco, dataPreco },
    }),
  ]);

  await registrarAuditoria({
    usuarioId: usuario.id,
    tabela: "ingredientes",
    registroId: ingredienteId,
    acao: "editar",
    campo: "precoCompra",
    valorAntigo: String(atual.precoCompra),
    valorNovo: String(novoPreco),
  });

  revalidatePath("/ingredientes");
}

/** Importa os ingredientes genéricos da TACO (idempotente) — só Administrador. */
export async function importarTacoAction() {
  const usuario = await exigirPerfil("ADMINISTRADOR");
  const resultado = await importarIngredientesTaco(prisma);

  for (const nome of resultado.criados) {
    const ing = await prisma.ingrediente.findFirst({ where: { nome, origemCadastro: "IMPORTADO_TACO" } });
    if (ing) {
      await registrarAuditoria({
        usuarioId: usuario.id,
        tabela: "ingredientes",
        registroId: ing.id,
        acao: "criar",
        campo: "origemCadastro",
        valorNovo: "IMPORTADO_TACO",
      });
    }
  }

  revalidatePath("/ingredientes");
  return resultado;
}
