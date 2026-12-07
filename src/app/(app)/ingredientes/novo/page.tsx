import { criarIngrediente } from "../actions";

function Campo({
  label,
  name,
  type = "text",
  step,
  required,
  help,
}: {
  label: string;
  name: string;
  type?: string;
  step?: string;
  required?: boolean;
  help?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        name={name}
        type={type}
        step={step}
        required={required}
        className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />
      {help && <p className="mt-1 text-xs text-neutral-400">{help}</p>}
    </div>
  );
}

export default function NovoIngredientePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Novo ingrediente</h1>
      <form action={criarIngrediente} className="space-y-8">
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Dados de compra</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Nome" name="nome" required />
            <Campo label="Categoria" name="categoria" />
            <div>
              <label className="mb-1 block text-sm font-medium">Unidade de compra</label>
              <select name="unidadeCompra" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                <option value="KG">Kg</option>
                <option value="L">Litro</option>
                <option value="UNIDADE">Unidade</option>
                <option value="CAIXA">Caixa</option>
              </select>
            </div>
            <Campo label="Preço de compra (R$)" name="precoCompra" type="number" step="0.01" required />
            <Campo label="Data do preço" name="dataPreco" type="date" required />
            <Campo label="Fornecedor" name="fornecedor" />
            <Campo label="Código de barras (EAN-13)" name="codigoBarras" />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Equivalências e perdas</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo
              label="Peso de 1 unidade (g)"
              name="pesoUnidadeG"
              type="number"
              step="0.01"
              help='Ex.: 1 ovo = 50g. Só necessário se a receita usar "unidade".'
            />
            <Campo
              label="Densidade (g por mL)"
              name="densidadeGPorMl"
              type="number"
              step="0.0001"
              help="Necessário para converter mL/L em gramas."
            />
            <Campo
              label="Fator de correção"
              name="fatorCorrecao"
              type="number"
              step="0.0001"
              help="FC = peso bruto ÷ peso líquido. 1 = sem perda de limpeza."
            />
            <Campo
              label="Perda de limpeza (%)"
              name="perdaLimpezaPct"
              type="number"
              step="0.01"
              help="Descascar, aparar, desossar etc. (referência; o FC acima é o usado no cálculo)."
            />
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-1 text-sm font-semibold text-neutral-500">
            Informação nutricional (por 100 g ou 100 mL)
          </h2>
          <p className="mb-4 text-xs text-amber-700">
            Deixe em branco o que não tiver certeza — nunca preencha com zero. O campo ficará marcado como
            “dado ausente” e a tabela nutricional da receita ficará PROVISÓRIA.
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Campo label="Energia (kcal)" name="energiaKcal" type="number" step="0.01" />
            <Campo label="Carboidratos (g)" name="carboidratosG" type="number" step="0.01" />
            <Campo label="Açúcares totais (g)" name="acucaresTotaisG" type="number" step="0.01" />
            <Campo label="Açúcares adicionados (g)" name="acucaresAdicionadosG" type="number" step="0.01" />
            <Campo label="Proteínas (g)" name="proteinaG" type="number" step="0.01" />
            <Campo label="Gorduras totais (g)" name="gordurasTotaisG" type="number" step="0.01" />
            <Campo label="Gorduras saturadas (g)" name="gordurasSaturadasG" type="number" step="0.01" />
            <Campo label="Gorduras trans (g)" name="gordurasTransG" type="number" step="0.01" />
            <Campo label="Fibra alimentar (g)" name="fibraG" type="number" step="0.01" />
            <Campo label="Sódio (mg)" name="sodioMg" type="number" step="0.01" />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Origem do dado</label>
              <select name="origem" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                <option value="ROTULO_FABRICANTE">Rótulo do fabricante</option>
                <option value="TACO">TACO</option>
                <option value="TBCA">TBCA</option>
                <option value="USDA">USDA</option>
                <option value="MANUAL">Digitação manual / estimativa</option>
                <option value="OUTRA">Outra</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-neutral-500">Alergênicos</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Lactose</label>
              <select name="lactose" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                <option value="NAO_CONTEM">Não contém</option>
                <option value="CONTEM">Contém</option>
                <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Glúten</label>
              <select name="gluten" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
                <option value="NAO_CONTEM">Não contém</option>
                <option value="CONTEM">Contém</option>
                <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
              </select>
            </div>
          </div>
        </section>

        <button
          type="submit"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Salvar ingrediente
        </button>
      </form>
    </div>
  );
}
