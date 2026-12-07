import { NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/lib/prisma";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { calcularReceitaVersao } from "@/lib/receitas/calculo-receita";
import { montarDadosRotulo } from "@/lib/rotulo/montar-rotulo";
import { RotuloPdfDocument, TAMANHOS_ROTULO, type TamanhoRotulo } from "@/lib/rotulo/pdf-rotulo";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await exigirUsuarioAutenticado();
  const tamanhoParam = req.nextUrl.searchParams.get("tamanho") ?? "A4";
  const tamanho: TamanhoRotulo = tamanhoParam in TAMANHOS_ROTULO ? (tamanhoParam as TamanhoRotulo) : "A4";

  const receita = await prisma.receita.findUnique({ where: { id } });
  if (!receita || !receita.versaoAtualId) return new Response("Não encontrada", { status: 404 });

  const versao = await prisma.receitaVersao.findUniqueOrThrow({ where: { id: receita.versaoAtualId } });

  if (usuario.perfil === "CONSULTA" && versao.statusAprovacao !== "APROVADO") {
    return new Response("Não aprovado", { status: 403 });
  }

  const dados = await montarDadosRotulo(receita.versaoAtualId);

  // Regra do briefing: só rótulo APROVADO e sem dado ausente pode ser
  // gerado/impresso como oficial — checado no servidor, não só na UI.
  if (versao.statusAprovacao !== "APROVADO") {
    return new Response("Esta versão ainda não foi aprovada — rótulo oficial bloqueado.", { status: 403 });
  }
  if (!dados.conformidade.podeGerarRotuloOficial) {
    return new Response(
      `Rótulo oficial bloqueado — dado(s) ausente(s): ${dados.conformidade.itensAusentesObrigatorios.join(", ")}`,
      { status: 403 },
    );
  }

  const resultado = await calcularReceitaVersao(receita.versaoAtualId);

  const buffer = await renderToBuffer(
    RotuloPdfDocument({
      nomeReceita: receita.nome,
      resultado,
      dados,
      numeroPorcoesOuUnidades: versao.numeroPorcoesOuUnidades,
      pesoPorcaoG: versao.pesoPorcaoG ? Number(versao.pesoPorcaoG) : null,
      tamanho,
    }),
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="rotulo-${receita.nome}.pdf"`,
    },
  });
}
