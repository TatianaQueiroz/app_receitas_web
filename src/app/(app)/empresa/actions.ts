"use server";

import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { revalidatePath } from "next/cache";

export async function salvarDadosEmpresaAction(formData: FormData) {
  const admin = await exigirPerfil("ADMINISTRADOR");

  function str(campo: string): string | null {
    const v = formData.get(campo);
    return v === null || v === "" ? null : String(v);
  }

  const dados = {
    razaoSocial: str("razaoSocial"),
    cnpj: str("cnpj"),
    endereco: str("endereco"),
    paisOrigem: str("paisOrigem") ?? "Brasil",
    atualizadoPorId: admin.id,
  };

  const atual = await prisma.dadosEmpresa.findFirst();
  if (atual) {
    await prisma.dadosEmpresa.update({ where: { id: atual.id }, data: dados });
  } else {
    await prisma.dadosEmpresa.create({ data: dados });
  }

  await registrarAuditoria({
    usuarioId: admin.id,
    tabela: "dados_empresa",
    registroId: atual?.id ?? "novo",
    acao: atual ? "editar" : "criar",
  });

  revalidatePath("/empresa");
}
