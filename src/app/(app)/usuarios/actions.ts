"use server";

import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

export async function convidarUsuario(formData: FormData) {
  const admin = await exigirPerfil("ADMINISTRADOR");

  const nome = String(formData.get("nome"));
  const email = String(formData.get("email")).toLowerCase().trim();
  const perfil = String(formData.get("perfil")) as "ADMINISTRADOR" | "APROVADOR" | "EDITOR" | "CONSULTA";
  const podeVerCusto = formData.get("podeVerCusto") === "on";
  const senhaProvisoria = String(formData.get("senhaProvisoria"));

  if (!nome || !email || senhaProvisoria.length < 8) {
    throw new Error("Nome, e-mail e senha provisória (8+ caracteres) são obrigatórios.");
  }

  const senhaHash = await bcrypt.hash(senhaProvisoria, 10);
  const usuario = await prisma.usuario.create({
    data: { nome, email, senhaHash, perfil, podeVerCusto },
  });

  await registrarAuditoria({ usuarioId: admin.id, tabela: "usuarios", registroId: usuario.id, acao: "criar" });
  revalidatePath("/usuarios");
}

export async function desativarUsuario(usuarioId: string) {
  const admin = await exigirPerfil("ADMINISTRADOR");
  await prisma.usuario.update({ where: { id: usuarioId }, data: { ativo: false } });
  await registrarAuditoria({
    usuarioId: admin.id,
    tabela: "usuarios",
    registroId: usuarioId,
    acao: "editar",
    campo: "ativo",
    valorNovo: "false",
  });
  revalidatePath("/usuarios");
}
