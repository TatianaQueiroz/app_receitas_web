import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { calcularReceitaVersao } from "@/lib/receitas/calculo-receita";
import { listarHistoricoVersoes } from "@/lib/receitas/repositorio";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { restaurarVersaoAction } from "./actions";
import { NOMES_NUTRIENTE, UNIDADES_NUTRIENTE, NUTRIENTES } from "@/lib/calculo/constantes";
import Link from "next/link";

const ROTULOS_STATUS: Record<string, string> = {
  RASCUNHO: "Rascunho",
  EM_REVISAO: "Em revisão",
  APROVADO: "Aprovado",
  PRECISA_REVISAR: "Precisa revisar",
};

function fmt(n: number | null | undefined, casas = 1) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export default async function VerReceitaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ conflito?: string }>;
}) {
  const { id } = await params;
  const { conflito } = await searchParams;
  const usuario = await exigirUsuarioAutenticado();
  const podeVerCusto = usuario.perfil !== "CONSULTA" || usuario.podeVerCusto;

  const receita = await prisma.receita.findUnique({ where: { id }, include: { versaoAtual: true } });
  if (!receita || !receita.versaoAtualId) notFound();

  if (usuario.perfil === "CONSULTA" && receita.versaoAtual?.statusAprovacao !== "APROVADO") {
    notFound();
  }

  const resultado = await calcularReceitaVersao(receita.versaoAtualId);
  const historico = await listarHistoricoVersoes(id);

  const ingredientesComFoto = await prisma.receitaIngrediente.findMany({
    where: { receitaVersaoId: receita.versaoAtualId, ingrediente: { fotoIngredienteUrl: { not: null } } },
    include: { ingrediente: { select: { nome: true, fotoIngredienteUrl: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{receita.nome}</h1>
          <p className="text-sm text-neutral-500">
            {receita.tipo === "COCCAO" ? "Cocção" : "Montagem"} · versão atual: v{receita.versaoAtual?.numeroVersao}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/receitas/${id}/rotulo`}
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Rótulo e aprovação
          </Link>
          {usuario.perfil !== "CONSULTA" && (
            <Link
              href={`/receitas/${id}/editar`}
              className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Editar (nova versão)
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`rounded px-2 py-1 text-xs font-semibold ${
            receita.versaoAtual?.statusAprovacao === "APROVADO"
              ? "bg-green-100 text-green-800"
              : receita.versaoAtual?.statusAprovacao === "PRECISA_REVISAR"
                ? "bg-amber-100 text-amber-800"
                : receita.versaoAtual?.statusAprovacao === "EM_REVISAO"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-neutral-100 text-neutral-700"
          }`}
        >
          Rótulo: {ROTULOS_STATUS[receita.versaoAtual?.statusAprovacao ?? "RASCUNHO"]}
        </span>
        {receita.versaoAtual?.motivoRevisao && (
          <span className="text-xs text-amber-700">— {receita.versaoAtual.motivoRevisao}</span>
        )}
      </div>

      {conflito && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Esta receita foi alterada por outra pessoa enquanto você editava. Abra "Editar" novamente para ver a
          versão mais recente antes de refazer suas mudanças — nada foi sobrescrito.
        </p>
      )}

      {resultado.provisorio && (
        <div className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-semibold">⚠️ Tabela PROVISÓRIA — dado(s) ausente(s):</p>
          <ul className="mt-1 list-inside list-disc">
            {resultado.lacunas.map((l, i) => (
              <li key={i}>
                {l.descricao}
                {l.link && (
                  <>
                    {" — "}
                    <Link href={l.link} className="underline hover:text-amber-900">
                      cadastrar agora
                    </Link>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {ingredientesComFoto.length > 0 && (
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-neutral-500">Fotos dos ingredientes</h2>
          <div className="flex flex-wrap gap-4">
            {ingredientesComFoto.map((ri) => (
              <div key={ri.id} className="w-24 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ri.ingrediente.fotoIngredienteUrl!}
                  alt={ri.ingrediente.nome}
                  className="h-24 w-24 rounded-md border border-neutral-200 object-cover"
                />
                <p className="mt-1 truncate text-xs text-neutral-500">{ri.ingrediente.nome}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Rendimento</h2>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-neutral-400">Peso cru total</p>
            <p className="text-lg font-semibold">{fmt(resultado.pesoCruTotalG, 0)} g</p>
          </div>
          <div>
            <p className="text-neutral-400">Peso final</p>
            <p className="text-lg font-semibold">{fmt(resultado.pesoFinalG, 0)} g</p>
          </div>
          <div>
            <p className="text-neutral-400">% de perda</p>
            <p className="text-lg font-semibold">
              {resultado.rendimento ? fmt(resultado.rendimento.perdaProcessoPct * 100, 1) : "—"}%
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">
          Tabela nutricional PROVISÓRIA (por 100 g{resultado.nutricional.porPorcao ? " e por porção" : ""})
        </h2>
        {!resultado.nutricional.por100g ? (
          <p className="text-sm text-neutral-400">Não foi possível calcular — ver lacunas acima.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-500">
              <tr>
                <th className="py-1">Nutriente</th>
                <th className="py-1 text-right">100 g</th>
                {resultado.nutricional.porPorcao && <th className="py-1 text-right">Porção</th>}
                {resultado.nutricional.percentualVD && <th className="py-1 text-right">%VD*</th>}
              </tr>
            </thead>
            <tbody>
              {NUTRIENTES.map((n) => (
                <tr key={n} className="border-t border-neutral-100">
                  <td className="py-1.5">{NOMES_NUTRIENTE[n]}</td>
                  <td className="py-1.5 text-right">
                    {fmt(resultado.nutricional.por100g![n])} {UNIDADES_NUTRIENTE[n]}
                  </td>
                  {resultado.nutricional.porPorcao && (
                    <td className="py-1.5 text-right">
                      {fmt(resultado.nutricional.porPorcao[n])} {UNIDADES_NUTRIENTE[n]}
                    </td>
                  )}
                  {resultado.nutricional.percentualVD && (
                    <td className="py-1.5 text-right">
                      {resultado.nutricional.percentualVD[n] != null
                        ? `${fmt(resultado.nutricional.percentualVD[n])}%`
                        : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-neutral-400">
          *%VD com base em uma dieta de 2.000 kcal ou 8.400 kJ. Seus valores diários podem ser maiores ou
          menores dependendo de suas necessidades energéticas. Layout final de impressão será feito na etapa 2.
        </p>
        {resultado.nutricional.lupaFrontal && (
          <div className="mt-4 flex gap-2">
            {Object.values(resultado.nutricional.lupaFrontal)
              .filter((l) => l.altoEm)
              .map((l) => (
                <span key={l.rotulo} className="rounded bg-neutral-900 px-2 py-1 text-xs font-semibold text-white">
                  {l.rotulo}
                </span>
              ))}
          </div>
        )}
      </section>

      {podeVerCusto && resultado.custo && (() => {
        const custo = resultado.custo;
        return (
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-neutral-500">Custo</h2>
          <div className="mb-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-neutral-400">Custo total da receita</p>
              <p className="text-lg font-semibold">R$ {fmt(custo.custoTotalReceita, 2)}</p>
            </div>
            <div>
              <p className="text-neutral-400">Sem perda de limpeza</p>
              <p className="text-lg font-semibold">R$ {fmt(custo.custoIngredientesSemPerda, 2)}</p>
            </div>
            <div>
              <p className="text-neutral-400">Custo por kg final</p>
              <p className="text-lg font-semibold">R$ {fmt(resultado.custoPorUnidade?.custoPorKgProdutoFinal, 2)}</p>
            </div>
            <div>
              <p className="text-neutral-400">Custo por porção/unidade</p>
              <p className="text-lg font-semibold">
                {resultado.custoPorUnidade?.custoPorUnidadeOuPorcao != null
                  ? `R$ ${fmt(resultado.custoPorUnidade.custoPorUnidadeOuPorcao, 2)}`
                  : "—"}
              </p>
            </div>
          </div>

          <table className="w-full text-sm">
            <thead className="text-left text-neutral-500">
              <tr>
                <th className="py-1">Ingrediente</th>
                <th className="py-1 text-right">Custo (com perda)</th>
                <th className="py-1 text-right">Impacto da perda</th>
                <th className="py-1 text-right">% do custo total</th>
              </tr>
            </thead>
            <tbody>
              {custo.ingredientes.map((i) => (
                <tr key={i.nome} className="border-t border-neutral-100">
                  <td className="py-1.5">{i.nome}</td>
                  <td className="py-1.5 text-right">R$ {fmt(i.custoComPerda, 2)}</td>
                  <td className="py-1.5 text-right">R$ {fmt(i.impactoPerda, 2)}</td>
                  <td className="py-1.5 text-right">{fmt(custo.participacaoPct[i.nome], 1)}%</td>
                </tr>
              ))}
              {custo.itensExtras.map((item) => (
                <tr key={item.descricao} className="border-t border-neutral-100">
                  <td className="py-1.5">{item.descricao} (extra)</td>
                  <td className="py-1.5 text-right">R$ {fmt(item.valor, 2)}</td>
                  <td className="py-1.5 text-right">—</td>
                  <td className="py-1.5 text-right">{fmt(custo.participacaoPct[item.descricao], 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        );
      })()}

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Histórico de versões</h2>
        <ul className="space-y-2 text-sm">
          {historico.map((v) => (
            <li key={v.id} className="flex items-center justify-between border-t border-neutral-100 pt-2 first:border-0 first:pt-0">
              <span>
                v{v.numeroVersao} — {v.criadoPor.nome} em {v.criadoEm.toLocaleString("pt-BR")}
                {v.comentarioVersao && <span className="text-neutral-400"> · {v.comentarioVersao}</span>}
              </span>
              {v.id !== receita.versaoAtualId && (
                <form action={async () => {
                  "use server";
                  await restaurarVersaoAction(id, v.id);
                }}>
                  <button className="text-neutral-500 underline hover:text-neutral-900">restaurar</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
