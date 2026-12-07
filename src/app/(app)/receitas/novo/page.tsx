import { prisma } from "@/lib/prisma";
import { criarReceitaAction } from "../actions";
import { SeletorIngredientes } from "../SeletorIngredientes";

export default async function NovaReceitaPage() {
  const ingredientes = await prisma.ingrediente.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Nova receita</h1>

      {ingredientes.length === 0 ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Cadastre ao menos um ingrediente antes de criar uma receita.
        </p>
      ) : (
        <form action={criarReceitaAction} className="space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Nome da receita</label>
                <input name="nome" required className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Tipo</label>
                <select name="tipo" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                  <option value="COCCAO">Cocção (tem perda de processo)</option>
                  <option value="MONTAGEM">Montagem sem cocção (ex.: bandeja de frios)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-neutral-500">Ingredientes</h2>
            <SeletorIngredientes opcoes={ingredientes} />
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-neutral-500">Rendimento</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Peso final medido (g)</label>
                <input name="pesoFinalMedidoG" type="number" step="0.01" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
                <p className="mt-1 text-xs text-neutral-400">
                  Preencha isto OU a % de perda abaixo — se preencher o peso final medido, ele tem prioridade.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">% de perda de processo (alternativa)</label>
                <input name="perdaProcessoPct" type="number" step="0.01" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Número de porções/unidades</label>
                <input name="numeroPorcoesOuUnidades" type="number" step="1" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Peso da porção (g) — para %VD</label>
                <input name="pesoPorcaoG" type="number" step="0.01" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-neutral-500">Custos extras e precificação (opcional)</h2>
            <input type="hidden" name="itensExtrasJson" value="[]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Margem de lucro (%)</label>
                <input name="margemLucroPct" type="number" step="0.01" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Impostos (%)</label>
                <input name="impostosPct" type="number" step="0.01" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
              </div>
            </div>
            <p className="mt-2 text-xs text-neutral-400">
              Itens extras (embalagem, mão de obra, gás, energia) podem ser adicionados depois de criar a receita.
            </p>
          </section>

          <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
            Salvar receita
          </button>
        </form>
      )}
    </div>
  );
}
