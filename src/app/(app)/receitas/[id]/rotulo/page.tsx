import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { montarDadosRotulo } from "@/lib/rotulo/montar-rotulo";
import {
  salvarRotuloAction,
  enviarParaRevisaoAction,
  aprovarVersaoAction,
  marcarPrecisaRevisarAction,
} from "./actions";
import Link from "next/link";

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  EM_REVISAO: "Em revisão",
  APROVADO: "Aprovado",
  PRECISA_REVISAR: "Precisa revisar",
};

function Campo({ label, name, defaultValue, textarea = false }: { label: string; name: string; defaultValue?: string | null; textarea?: boolean }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {textarea ? (
        <textarea name={name} defaultValue={defaultValue ?? ""} rows={2} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
      ) : (
        <input name={name} defaultValue={defaultValue ?? ""} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
      )}
    </div>
  );
}

export default async function RotuloPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await exigirUsuarioAutenticado();
  const podeEditar = usuario.perfil === "ADMINISTRADOR" || usuario.perfil === "EDITOR";
  const podeAprovar = usuario.perfil === "ADMINISTRADOR" || usuario.perfil === "APROVADOR";

  const receita = await prisma.receita.findUnique({ where: { id }, include: { versaoAtual: true } });
  if (!receita || !receita.versaoAtualId) notFound();
  if (usuario.perfil === "CONSULTA" && receita.versaoAtual?.statusAprovacao !== "APROVADO") notFound();

  const dados = await montarDadosRotulo(receita.versaoAtualId);
  const salvarComId = salvarRotuloAction.bind(null, id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Rótulo — {dados.receitaNome}</h1>
          <p className="text-sm text-neutral-500">Status: {STATUS_LABEL[dados.statusAprovacao]}</p>
        </div>
        <Link href={`/receitas/${id}`} className="text-sm text-neutral-600 underline hover:text-neutral-900">
          ← voltar para a receita
        </Link>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Painel de Conformidade</h2>
        <p className="mb-3 text-xs text-neutral-400">
          O rótulo oficial só pode ser gerado (PDF/impressão) quando não houver nenhum item "ausente" abaixo.
        </p>
        <ul className="divide-y divide-neutral-100 text-sm">
          {dados.conformidade.itens.map((item) => (
            <li key={item.chave} className="flex items-center justify-between py-1.5">
              <span>
                {item.rotulo} <span className="text-xs text-neutral-400">({item.artigo})</span>
              </span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-semibold ${
                  item.status === "obrigatorio_ok" || item.status === "opcional_ok"
                    ? "bg-green-100 text-green-800"
                    : item.status === "pendente"
                      ? "bg-neutral-100 text-neutral-600"
                      : "bg-red-100 text-red-800"
                }`}
              >
                {item.status === "obrigatorio_ok" && "Obrigatório — OK"}
                {item.status === "opcional_ok" && "Voluntário — OK"}
                {item.status === "pendente" && "Voluntário — pendente"}
                {item.status === "ausente" && "Obrigatório — dado ausente"}
              </span>
            </li>
          ))}
        </ul>
        {!dados.conformidade.podeGerarRotuloOficial && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Rótulo oficial BLOQUEADO — faltam: {dados.conformidade.itensAusentesObrigatorios.join(", ")}.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Declarações calculadas automaticamente</h2>
        <div className="space-y-2 text-sm">
          <p>
            <strong>Alergênicos:</strong> {dados.alergenicosTexto ?? "Nenhum alergênico cadastrado como \"contém\"."}
          </p>
          {dados.podeConterTexto && (
            <p>
              <strong>Contaminação cruzada:</strong> {dados.podeConterTexto}
            </p>
          )}
          <p>
            <strong>Lactose:</strong>{" "}
            {dados.lactoseErro
              ? dados.lactoseErro
              : dados.contemLactose == null
                ? "—"
                : dados.contemLactose
                  ? `CONTÉM LACTOSE (${dados.lactoseMgPor100gProdutoFinal?.toFixed(1)} mg/100g no produto final)`
                  : "Não atinge o limite para declarar (abaixo de 100 mg/100g)"}
          </p>
          <p>
            <strong>Glúten:</strong> {dados.gluteTexto}
          </p>
          <p>
            <strong>Lista de ingredientes:</strong> {dados.listaIngredientesTexto ?? "—"}
          </p>
          {dados.lupaFrontal && (
            <p>
              <strong>Lupa frontal ({dados.tipoFisico === "LIQUIDO" ? "líquido, por 100 mL" : "sólido, por 100 g"}):</strong>{" "}
              {Object.values(dados.lupaFrontal).some((l) => l.altoEm)
                ? Object.values(dados.lupaFrontal)
                    .filter((l) => l.altoEm)
                    .map((l) => l.rotulo)
                    .join(" · ")
                : "Nenhum alerta"}
            </p>
          )}
        </div>
      </section>

      {podeEditar && (
        <form action={salvarComId} className="space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-neutral-500">Campos editáveis do rótulo (RDC 727/2022)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Comercialização</label>
                <select name="tipoComercializacao" defaultValue={dados.tipoComercializacao} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                  <option value="EMBALADO_TERCEIROS">Vendido embalado para terceiros (tudo obrigatório)</option>
                  <option value="FRACIONADO_ESTABELECIMENTO">
                    Fracionado e vendido no próprio estabelecimento (tabela/alergênicos/lactose voluntários)
                  </option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Tipo físico (para a lupa frontal)</label>
                <select name="tipoFisico" defaultValue={dados.tipoFisico} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                  <option value="SOLIDO">Sólido (limites por 100 g)</option>
                  <option value="LIQUIDO">Líquido (limites por 100 mL)</option>
                </select>
              </div>
              <Campo label="Denominação de venda" name="denominacaoVenda" defaultValue={dados.rotuloTexto?.denominacaoVenda} />
              <Campo label="Conteúdo líquido" name="conteudoLiquido" defaultValue={dados.rotuloTexto?.conteudoLiquido} />
              <Campo
                label="Identificação do fabricante (nome/razão social, endereço, país e município de origem)"
                name="fabricanteInfo"
                defaultValue={dados.rotuloTexto?.fabricanteInfo ?? (dados.dadosEmpresa ? `${dados.dadosEmpresa.razaoSocial ?? ""} — ${dados.dadosEmpresa.endereco ?? ""}` : null)}
                textarea
              />
              <Campo label="Instruções de conservação" name="instrucoesConservacao" defaultValue={dados.rotuloTexto?.instrucoesConservacao} textarea />
              <Campo label="Instruções de uso/preparo" name="instrucoesUsoPreparo" defaultValue={dados.rotuloTexto?.instrucoesUsoPreparo} textarea />
              <Campo
                label='Contaminação cruzada — "PODE CONTER" (lista livre, separada por vírgula)'
                name="podeConterTexto"
                defaultValue={dados.rotuloTexto?.podeConterTexto}
                textarea
              />
              <Campo label="Lote (de um lote de produção específico)" name="lote" defaultValue={dados.rotuloTexto?.lote} />
              <Campo label="Validade (de um lote de produção específico)" name="validade" defaultValue={dados.rotuloTexto?.validade} />
            </div>
          </section>
          <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
            Salvar campos do rótulo
          </button>
        </form>
      )}

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Fluxo de aprovação</h2>
        <div className="flex flex-wrap gap-2">
          {podeEditar && dados.statusAprovacao !== "EM_REVISAO" && dados.statusAprovacao !== "APROVADO" && (
            <form action={async () => { "use server"; await enviarParaRevisaoAction(id); }}>
              <button className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-50">Enviar para revisão</button>
            </form>
          )}
          {podeAprovar && (
            <form action={async () => { "use server"; await aprovarVersaoAction(id); }}>
              <button className="rounded-md bg-green-700 px-3 py-2 text-sm font-medium text-white hover:bg-green-800">
                Aprovar rótulo
              </button>
            </form>
          )}
          {(podeAprovar || podeEditar) && dados.statusAprovacao === "APROVADO" && (
            <form action={async () => { "use server"; await marcarPrecisaRevisarAction(id, "Marcado manualmente"); }}>
              <button className="rounded-md border border-amber-300 px-3 py-2 text-sm text-amber-800 hover:bg-amber-50">
                Marcar como "precisa revisar"
              </button>
            </form>
          )}
        </div>
        <p className="mt-3 text-xs text-neutral-400">
          Só Administrador ou Aprovador podem aprovar. Alterar um ingrediente, preço ou regra legal usado por esta
          receita marca automaticamente "precisa revisar".
        </p>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Relatórios</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          <a href={`/api/receitas/${id}/pdf/ficha-tecnica`} className="rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-50">
            Baixar ficha técnica (PDF)
          </a>
          {dados.conformidade.podeGerarRotuloOficial ? (
            <>
              <a href={`/api/receitas/${id}/pdf/rotulo?tamanho=A4`} className="rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-50">
                Rótulo oficial — A4
              </a>
              <a href={`/api/receitas/${id}/pdf/rotulo?tamanho=A5`} className="rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-50">
                A5
              </a>
              <a href={`/api/receitas/${id}/pdf/rotulo?tamanho=A6`} className="rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-50">
                A6
              </a>
              <a href={`/api/receitas/${id}/pdf/rotulo?tamanho=10x15`} className="rounded-md border border-neutral-300 px-3 py-2 hover:bg-neutral-50">
                10x15 cm
              </a>
            </>
          ) : (
            <span className="rounded-md border border-neutral-200 px-3 py-2 text-neutral-400">Rótulo oficial (PDF) — bloqueado</span>
          )}
        </div>
        {!dados.conformidade.podeGerarRotuloOficial && (
          <p className="mt-2 text-xs text-red-700">Rótulo oficial bloqueado — veja o Painel de Conformidade acima.</p>
        )}
        {dados.statusAprovacao !== "APROVADO" && (
          <p className="mt-2 text-xs text-amber-700">
            O rótulo oficial também exige que esta versão esteja APROVADA.
          </p>
        )}
      </section>
    </div>
  );
}
