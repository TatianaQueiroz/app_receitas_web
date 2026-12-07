import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { SeletorIngredientes } from "../../SeletorIngredientes";
import { salvarNovaVersaoAction } from "../actions";

export default async function EditarReceitaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receita = await prisma.receita.findUnique({
    where: { id },
    include: { versaoAtual: { include: { ingredientes: { include: { ingrediente: true } } } } },
  });
  if (!receita || !receita.versaoAtual) notFound();

  const ingredientesDisponiveis = await prisma.ingrediente.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });

  const v = receita.versaoAtual;
  const valoresIniciais = v.ingredientes.map((ri) => ({
    ingredienteId: ri.ingredienteId,
    quantidade: String(ri.quantidade),
    unidade: ri.unidade as any,
    retencaoNutrientesPct: String(ri.retencaoNutrientesPct),
  }));

  const acao = salvarNovaVersaoAction.bind(null, id);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Editar {receita.nome}</h1>
      <p className="text-sm text-neutral-500">
        Salvar cria a versão v{v.numeroVersao + 1}. A v{v.numeroVersao} fica no histórico e pode ser restaurada.
      </p>

      <form action={acao} className="space-y-6">
        <input type="hidden" name="versaoBaseId" value={v.id} />

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Ingredientes</h2>
          <SeletorIngredientes opcoes={ingredientesDisponiveis} valoresIniciais={valoresIniciais} />
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Rendimento</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Peso final medido (g)</label>
              <input
                name="pesoFinalMedidoG"
                type="number"
                step="0.01"
                defaultValue={v.pesoFinalMedidoG ? Number(v.pesoFinalMedidoG) : undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">% de perda de processo (alternativa)</label>
              <input
                name="perdaProcessoPct"
                type="number"
                step="0.01"
                defaultValue={v.perdaProcessoPct ? Number(v.perdaProcessoPct) : undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Número de porções/unidades</label>
              <input
                name="numeroPorcoesOuUnidades"
                type="number"
                step="1"
                defaultValue={v.numeroPorcoesOuUnidades ?? undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Peso da porção (g) — para %VD</label>
              <input
                name="pesoPorcaoG"
                type="number"
                step="0.01"
                defaultValue={v.pesoPorcaoG ? Number(v.pesoPorcaoG) : undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Custos extras e precificação</h2>
          <input type="hidden" name="itensExtrasJson" value={JSON.stringify(v.itensExtras ?? [])} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Margem de lucro (%)</label>
              <input
                name="margemLucroPct"
                type="number"
                step="0.01"
                defaultValue={v.margemLucroPct ? Number(v.margemLucroPct) : undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Impostos (%)</label>
              <input
                name="impostosPct"
                type="number"
                step="0.01"
                defaultValue={v.impostosPct ? Number(v.impostosPct) : undefined}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <div>
          <label className="mb-1 block text-sm font-medium">Comentário desta alteração (opcional)</label>
          <input name="comentarioVersao" className="w-full max-w-md rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </div>

        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
          Salvar nova versão
        </button>
      </form>
    </div>
  );
}
