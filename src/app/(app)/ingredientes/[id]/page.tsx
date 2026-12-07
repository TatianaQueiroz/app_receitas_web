import { prisma } from "@/lib/prisma";
import { atualizarIngrediente, enviarFotoIngredienteAction } from "./actions";
import { historicoDoRegistro } from "@/lib/auditoria";
import { ALERGENICOS_OFICIAIS } from "@/lib/rotulo/constantes";
import { notFound } from "next/navigation";
import { ConsultaOpenFoodFacts } from "./ConsultaOpenFoodFacts";
import { LeituraIA } from "./LeituraIA";

function Campo({
  label,
  name,
  type = "text",
  step,
  defaultValue,
  help,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
  defaultValue?: string | number | null;
  help?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        name={name}
        type={type}
        step={step}
        defaultValue={defaultValue ?? undefined}
        className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />
      {help && <p className="mt-1 text-xs text-neutral-400">{help}</p>}
    </div>
  );
}

function FormularioFoto({
  titulo,
  tipo,
  ingredienteId,
  urlAtual,
}: {
  titulo: string;
  tipo: "INGREDIENTE" | "ROTULO";
  ingredienteId: string;
  urlAtual: string | null;
}) {
  const acao = enviarFotoIngredienteAction.bind(null, ingredienteId, tipo);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{titulo}</p>
      {urlAtual ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={urlAtual} alt={titulo} className="h-40 w-full rounded-md border border-neutral-300 object-contain" />
      ) : (
        <div className="flex h-40 w-full items-center justify-center rounded-md border border-dashed border-neutral-300 text-xs text-neutral-400">
          Nenhuma foto enviada
        </div>
      )}
      <form action={acao} className="flex items-center gap-2">
        <input type="file" name="foto" accept="image/jpeg,image/png" required className="text-xs" />
        <button type="submit" className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-50">
          Enviar
        </button>
      </form>
      <p className="text-xs text-neutral-400">JPG ou PNG, até 8 MB. A foto é comprimida automaticamente ao enviar.</p>
    </div>
  );
}

export default async function EditarIngredientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ingrediente = await prisma.ingrediente.findUnique({
    where: { id },
    include: { nutrientes: true, alergenicos: true },
  });
  if (!ingrediente) notFound();

  const historico = await historicoDoRegistro("ingredientes", id);
  const nutr = ingrediente.nutrientes;
  const acaoComId = atualizarIngrediente.bind(null, id);
  const alergenicosAtuais = new Map(ingrediente.alergenicos.map((a) => [a.alergenico, a.derivado]));

  const origemCadastroLabel: Record<string, string> = {
    MANUAL: "Cadastro manual",
    IMPORTADO_TACO: "Importado da TACO",
    IMPORTADO_OPEN_FOOD_FACTS: "Importado do Open Food Facts",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Editar ingrediente</h1>
      {ingrediente.origemCadastro !== "MANUAL" && (
        <p className="rounded-md bg-neutral-100 px-3 py-2 text-xs text-neutral-600">
          {origemCadastroLabel[ingrediente.origemCadastro]}
          {ingrediente.origemCadastroFonte ? ` — ${ingrediente.origemCadastroFonte}` : ""}
          {ingrediente.origemCadastroCodigo ? ` (código ${ingrediente.origemCadastroCodigo})` : ""}
        </p>
      )}
      <form id="form-ingrediente" action={acaoComId} className="space-y-8">
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Dados de compra</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Nome" name="nome" defaultValue={ingrediente.nome} />
            <Campo label="Categoria" name="categoria" defaultValue={ingrediente.categoria} />
            <Campo
              label="Preço de compra (R$)"
              name="precoCompra"
              type="number"
              step="0.01"
              defaultValue={Number(ingrediente.precoCompra)}
              help="Alterar aqui registra no histórico de preços automaticamente."
            />
            <Campo
              label="Data do preço"
              name="dataPreco"
              type="date"
              defaultValue={ingrediente.dataPreco.toISOString().slice(0, 10)}
            />
            <Campo label="Fornecedor" name="fornecedor" defaultValue={ingrediente.fornecedor} />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Código de barras</h2>
          <ConsultaOpenFoodFacts codigoBarrasAtual={ingrediente.codigoBarras} />
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Equivalências e perdas</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo
              label="Peso de 1 unidade (g)"
              name="pesoUnidadeG"
              type="number"
              step="0.01"
              defaultValue={ingrediente.pesoUnidadeG ? Number(ingrediente.pesoUnidadeG) : null}
            />
            <Campo
              label="Densidade (g por mL)"
              name="densidadeGPorMl"
              type="number"
              step="0.0001"
              defaultValue={ingrediente.densidadeGPorMl ? Number(ingrediente.densidadeGPorMl) : null}
            />
            <Campo
              label="Fator de correção"
              name="fatorCorrecao"
              type="number"
              step="0.0001"
              defaultValue={Number(ingrediente.fatorCorrecao)}
            />
            <Campo
              label="Perda de limpeza (%)"
              name="perdaLimpezaPct"
              type="number"
              step="0.01"
              defaultValue={Number(ingrediente.perdaLimpezaPct)}
            />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-1 text-sm font-semibold text-neutral-500">
            Informação nutricional (por 100 g ou 100 mL)
          </h2>
          <p className="mb-4 text-xs text-amber-700">
            Deixe em branco o que não tiver certeza — nunca preencha com zero.
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Campo label="Energia (kcal)" name="energiaKcal" type="number" step="0.01" defaultValue={nutr?.energiaKcal ? Number(nutr.energiaKcal) : null} />
            <Campo label="Carboidratos (g)" name="carboidratosG" type="number" step="0.01" defaultValue={nutr?.carboidratosG ? Number(nutr.carboidratosG) : null} />
            <Campo label="Açúcares totais (g)" name="acucaresTotaisG" type="number" step="0.01" defaultValue={nutr?.acucaresTotaisG ? Number(nutr.acucaresTotaisG) : null} />
            <Campo label="Açúcares adicionados (g)" name="acucaresAdicionadosG" type="number" step="0.01" defaultValue={nutr?.acucaresAdicionadosG ? Number(nutr.acucaresAdicionadosG) : null} />
            <Campo label="Proteínas (g)" name="proteinaG" type="number" step="0.01" defaultValue={nutr?.proteinaG ? Number(nutr.proteinaG) : null} />
            <Campo label="Gorduras totais (g)" name="gordurasTotaisG" type="number" step="0.01" defaultValue={nutr?.gordurasTotaisG ? Number(nutr.gordurasTotaisG) : null} />
            <Campo label="Gorduras saturadas (g)" name="gordurasSaturadasG" type="number" step="0.01" defaultValue={nutr?.gordurasSaturadasG ? Number(nutr.gordurasSaturadasG) : null} />
            <Campo label="Gorduras trans (g)" name="gordurasTransG" type="number" step="0.01" defaultValue={nutr?.gordurasTransG ? Number(nutr.gordurasTransG) : null} />
            <Campo label="Fibra alimentar (g)" name="fibraG" type="number" step="0.01" defaultValue={nutr?.fibraG ? Number(nutr.fibraG) : null} />
            <Campo label="Sódio (mg)" name="sodioMg" type="number" step="0.01" defaultValue={nutr?.sodioMg ? Number(nutr.sodioMg) : null} />
          </div>
          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium">Origem do dado</label>
            <select name="origem" defaultValue={nutr?.origem ?? "MANUAL"} className="w-full max-w-xs rounded-md border border-neutral-300 px-3 py-2 text-sm">
              <option value="ROTULO_FABRICANTE">Rótulo do fabricante</option>
              <option value="TACO">TACO</option>
              <option value="TBCA">TBCA</option>
              <option value="USDA">USDA</option>
              <option value="MANUAL">Digitação manual / estimativa</option>
              <option value="OUTRA">Outra</option>
            </select>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-1 text-sm font-semibold text-neutral-500">
            Alergênicos, lactose e glúten (para o rótulo da Etapa 2)
          </h2>
          <p className="mb-4 text-xs text-neutral-400">
            Usados para montar automaticamente as advertências obrigatórias de alergênicos (RDC 727/2022, Arts.
            13-15), "CONTÉM LACTOSE" (RDC 727/2022, Art. 18) e "CONTÉM/NÃO CONTÉM GLÚTEN" (Lei 10.674/2003).
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Lactose</label>
              <select
                name="lactose"
                defaultValue={ingrediente.lactose}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              >
                <option value="NAO_CONTEM">Não contém</option>
                <option value="CONTEM">Contém</option>
                <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Glúten</label>
              <select
                name="gluten"
                defaultValue={ingrediente.gluten}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              >
                <option value="NAO_CONTEM">Não contém</option>
                <option value="CONTEM">Contém</option>
                <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
              </select>
            </div>
            <Campo
              label="Lactose (mg por 100 g/mL)"
              name="lactoseMgPor100g"
              type="number"
              step="0.01"
              defaultValue={nutr?.lactoseMgPor100g ? Number(nutr.lactoseMgPor100g) : null}
              help="Só precisa preencher se Lactose = Contém ou Risco de contaminação."
            />
          </div>

          <h3 className="mb-2 mt-5 text-sm font-medium text-neutral-600">
            Alergênicos presentes (Anexo III da RDC 727/2022)
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ALERGENICOS_OFICIAIS.map((a) => (
              <label key={a} className="flex items-center gap-3 rounded-md border border-neutral-200 px-3 py-2 text-sm">
                <input type="checkbox" name={`alergenico__${a}`} defaultChecked={alergenicosAtuais.has(a)} />
                <span className="flex-1">{a}</span>
                <span className="flex items-center gap-1 text-xs text-neutral-500">
                  <input
                    type="checkbox"
                    name={`alergenico_derivado__${a}`}
                    defaultChecked={alergenicosAtuais.get(a) === true}
                  />
                  derivado
                </span>
              </label>
            ))}
          </div>
        </section>

        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
          Salvar alterações
        </button>
      </form>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-neutral-500">Fotos</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <FormularioFoto
            titulo="Foto do ingrediente"
            tipo="INGREDIENTE"
            ingredienteId={id}
            urlAtual={ingrediente.fotoIngredienteUrl}
          />
          <FormularioFoto
            titulo="Foto da tabela nutricional (rótulo)"
            tipo="ROTULO"
            ingredienteId={id}
            urlAtual={ingrediente.fotoRotuloUrl}
          />
        </div>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-1 text-sm font-semibold text-neutral-500">Leitura assistida da tabela nutricional (IA)</h2>
        <p className="mb-4 text-xs text-neutral-400">
          A leitura é sempre uma sugestão — confira cada campo com a foto ao lado antes de confirmar. Nada é salvo
          sem essa confirmação explícita.
        </p>
        <LeituraIA ingredienteId={id} temFotoRotulo={!!ingrediente.fotoRotuloUrl} fotoRotuloUrl={ingrediente.fotoRotuloUrl} />
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-neutral-500">Histórico de alterações</h2>
        {historico.length === 0 ? (
          <p className="text-sm text-neutral-400">Nenhuma alteração registrada ainda.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {historico.map((h) => (
              <li key={h.id} className="text-neutral-600">
                {h.criadoEm.toLocaleString("pt-BR")} — {h.usuario?.nome ?? "—"} {h.acao}{" "}
                {h.campo && `(${h.campo}: ${h.valorAntigo ?? "—"} → ${h.valorNovo ?? "—"})`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
