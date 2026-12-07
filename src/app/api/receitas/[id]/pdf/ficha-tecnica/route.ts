import { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/prisma";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { calcularReceitaVersao } from "@/lib/receitas/calculo-receita";
import { montarDadosRotulo } from "@/lib/rotulo/montar-rotulo";
import { FichaTecnicaPdfDocument } from "@/lib/rotulo/pdf-ficha-tecnica";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await exigirUsuarioAutenticado();

  const receita = await prisma.receita.findUnique({ where: { id } });
  if (!receita || !receita.versaoAtualId) return new Response("Não encontrada", { status: 404 });

  if (usuario.perfil === "CONSULTA") {
    const versao = await prisma.receitaVersao.findUnique({ where: { id: receita.versaoAtualId } });
    if (versao?.statusAprovacao !== "APROVADO") return new Response("Não aprovado", { status: 403 });
  }

  const mostrarCusto = usuario.perfil === "ADMINISTRADOR" || usuario.perfil === "EDITOR" || usuario.podeVerCusto;

  const resultado = await calcularReceitaVersao(receita.versaoAtualId);
  const dados = await montarDadosRotulo(receita.versaoAtualId);

  const ingredientesComFoto = await prisma.receitaIngrediente.findMany({
    where: { receitaVersaoId: receita.versaoAtualId, ingrediente: { fotoIngredienteUrl: { not: null } } },
    include: { ingrediente: { select: { nome: true, fotoIngredienteUrl: true } } },
  });
  const fotosIngredientes = ingredientesComFoto.map((ri) => ({
    nome: ri.ingrediente.nome,
    fotoUrl: ri.ingrediente.fotoIngredienteUrl!,
  }));

  const buffer = await renderToBuffer(
    FichaTecnicaPdfDocument({ nomeReceita: receita.nome, resultado, dados, mostrarCusto, fotosIngredientes }),
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="ficha-tecnica-${receita.nome}.pdf"`,
    },
  });
}
