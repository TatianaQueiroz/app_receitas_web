import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { calcularReceitaVersao } from "@/lib/receitas/calculo-receita";

export async function GET() {
  const usuario = await exigirUsuarioAutenticado();
  const podeVerCusto = usuario.perfil === "ADMINISTRADOR" || usuario.perfil === "EDITOR" || usuario.podeVerCusto;
  const somenteAprovadas = usuario.perfil === "CONSULTA";

  const workbook = new ExcelJS.Workbook();

  const ingredientes = await prisma.ingrediente.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } });
  const shIng = workbook.addWorksheet("Ingredientes");
  shIng.addRow(["Nome", "Categoria", "Unidade de compra", "Preço de compra", "Fornecedor"]);
  for (const i of ingredientes) {
    shIng.addRow([i.nome, i.categoria ?? "", i.unidadeCompra, Number(i.precoCompra), i.fornecedor ?? ""]);
  }

  const receitas = await prisma.receita.findMany({
    where: { ativo: true, ...(somenteAprovadas ? { versaoAtual: { statusAprovacao: "APROVADO" } } : {}) },
    include: { versaoAtual: true },
    orderBy: { nome: "asc" },
  });

  const shRec = workbook.addWorksheet("Receitas");
  const colunasRec = ["Nome", "Tipo", "Versão", "Status do rótulo", "Peso final (g)"];
  if (podeVerCusto) colunasRec.push("Custo total (R$)", "Custo por unidade/porção (R$)");
  shRec.addRow(colunasRec);

  for (const r of receitas) {
    if (!r.versaoAtualId) continue;
    const resultado = await calcularReceitaVersao(r.versaoAtualId);
    const linha = [
      r.nome,
      r.tipo,
      r.versaoAtual?.numeroVersao ?? "",
      r.versaoAtual?.statusAprovacao ?? "",
      resultado.pesoFinalG ?? "",
    ];
    if (podeVerCusto) {
      linha.push(resultado.custo?.custoTotalReceita ?? "", resultado.custoPorUnidade?.custoPorUnidadeOuPorcao ?? "");
    }
    shRec.addRow(linha);
  }

  if (podeVerCusto) {
    const shCusto = workbook.addWorksheet("Custos por ingrediente");
    shCusto.addRow(["Receita", "Ingrediente", "Custo com perda (R$)", "% do custo total"]);
    for (const r of receitas) {
      if (!r.versaoAtualId) continue;
      const resultado = await calcularReceitaVersao(r.versaoAtualId);
      if (!resultado.custo) continue;
      for (const ing of resultado.custo.ingredientes) {
        shCusto.addRow([r.nome, ing.nome, ing.custoComPerda, resultado.custo.participacaoPct[ing.nome] ?? ""]);
      }
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="irmaos-kehdi-exportacao.xlsx"',
    },
  });
}
