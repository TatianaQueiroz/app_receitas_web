"use client";

import { useMemo, useState, useTransition } from "react";
import { lerRotuloComIAAction, confirmarLeituraIAAction } from "./actions";
import { camposBaixaConfianca, type SugestaoLeituraIA } from "@/lib/leitura-ia/schema-sugestao";
import { conferirProporcaoPorcao, conferirCoerenciaKcal } from "@/lib/leitura-ia/validacoes";
import { NUTRIENTES, NOMES_NUTRIENTE, UNIDADES_NUTRIENTE, type NutrienteChave } from "@/lib/calculo/constantes";
import { ALERGENICOS_OFICIAIS } from "@/lib/rotulo/constantes";

type ValoresNutrientes = Record<NutrienteChave, number | null>;

function valoresIniciais(sugestao: SugestaoLeituraIA, chave: "nutrientesPor100g" | "nutrientesPorPorcao"): ValoresNutrientes {
  return Object.fromEntries(NUTRIENTES.map((n) => [n, sugestao[chave][n].valor])) as ValoresNutrientes;
}

/** Tenta casar o texto de alergênico lido pela IA com a lista oficial (nomes longos da RDC 727/2022). */
function sugeridoPelaIA(nomeOficial: string, lidos: SugestaoLeituraIA["alergenicos"]["valor"]): boolean {
  if (!lidos) return false;
  const nomeOficialLower = nomeOficial.toLowerCase();
  return lidos.some((l) => {
    const termo = l.alergenico.toLowerCase();
    return nomeOficialLower.includes(termo) || termo.includes(nomeOficialLower.split(",")[0].split(" ")[0]);
  });
}

export function LeituraIA({
  ingredienteId,
  temFotoRotulo,
  fotoRotuloUrl,
}: {
  ingredienteId: string;
  temFotoRotulo: boolean;
  fotoRotuloUrl: string | null;
}) {
  const [sugestao, setSugestao] = useState<SugestaoLeituraIA | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [salvando, iniciarSalvar] = useTransition();

  const [nomeProduto, setNomeProduto] = useState("");
  const [por100g, setPor100g] = useState<ValoresNutrientes | null>(null);
  const [porPorcao, setPorPorcao] = useState<ValoresNutrientes | null>(null);
  const [lactoseMgPor100g, setLactoseMgPor100g] = useState<number | null>(null);
  const [lactose, setLactose] = useState<"CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA">("NAO_CONTEM");
  const [gluten, setGluten] = useState<"CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA">("NAO_CONTEM");
  const [alergenicosMarcados, setAlergenicosMarcados] = useState<Record<string, boolean>>({});

  const camposBaixos = useMemo(() => (sugestao ? new Set(camposBaixaConfianca(sugestao)) : new Set<string>()), [sugestao]);

  const avisos = useMemo(() => {
    if (!por100g) return [];
    const lista = [...conferirCoerenciaKcal(por100g)];
    if (sugestao?.pesoPorcaoG.valor && porPorcao) {
      lista.push(...conferirProporcaoPorcao(por100g, porPorcao, sugestao.pesoPorcaoG.valor));
    }
    return lista;
  }, [por100g, porPorcao, sugestao]);

  function ler() {
    setErro(null);
    setSalvo(false);
    iniciar(async () => {
      try {
        const resultado = await lerRotuloComIAAction(ingredienteId);
        setSugestao(resultado.sugestao);
        setNomeProduto(resultado.sugestao.nomeProduto.valor ?? "");
        setPor100g(valoresIniciais(resultado.sugestao, "nutrientesPor100g"));
        setPorPorcao(valoresIniciais(resultado.sugestao, "nutrientesPorPorcao"));
        setLactoseMgPor100g(resultado.sugestao.lactoseMgPor100g.valor);
        setLactose(resultado.sugestao.lactose.valor ?? "NAO_CONTEM");
        setGluten(resultado.sugestao.gluten.valor ?? "NAO_CONTEM");
        const marcados: Record<string, boolean> = {};
        for (const a of ALERGENICOS_OFICIAIS) {
          marcados[a] = sugeridoPelaIA(a, resultado.sugestao.alergenicos.valor);
        }
        setAlergenicosMarcados(marcados);
      } catch (e: any) {
        setErro(e?.message ?? "Erro ao ler a foto com IA.");
      }
    });
  }

  function confirmar() {
    if (!por100g) return;
    setErro(null);
    iniciarSalvar(async () => {
      try {
        await confirmarLeituraIAAction(ingredienteId, {
          nomeProduto,
          nutrientesPor100g: por100g,
          lactoseMgPor100g,
          lactose,
          gluten,
          alergenicos: ALERGENICOS_OFICIAIS.filter((a) => alergenicosMarcados[a]).map((a) => ({
            alergenico: a,
            derivado: false,
          })),
          codigoBarras: sugestao?.codigoBarrasLido.valor ?? null,
        });
        setSalvo(true);
        setSugestao(null);
      } catch (e: any) {
        setErro(e?.message ?? "Erro ao salvar a leitura confirmada.");
      }
    });
  }

  if (!temFotoRotulo) {
    return (
      <p className="text-sm text-neutral-400">
        Envie a foto da tabela nutricional acima para poder usar a leitura assistida por IA.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {!sugestao && (
        <button
          type="button"
          onClick={ler}
          disabled={pendente}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-50 disabled:opacity-50"
        >
          {pendente ? "Lendo a foto com IA..." : "Ler tabela nutricional da foto (IA)"}
        </button>
      )}

      {salvo && <p className="text-sm text-green-700">✓ Leitura confirmada e salva.</p>}
      {erro && <p className="text-sm text-red-700">{erro}</p>}

      {sugestao && por100g && (
        <div className="grid grid-cols-1 gap-4 rounded-md border border-amber-300 bg-amber-50 p-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-amber-900">
              ⚠️ Sugestão da IA — revise com a foto ao lado e confirme antes de salvar. Nada foi salvo ainda.
            </p>
            {fotoRotuloUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoRotuloUrl} alt="Foto da tabela nutricional" className="max-h-96 w-full rounded-md border border-neutral-300 object-contain" />
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Nome do produto lido</label>
              <input
                value={nomeProduto}
                onChange={(e) => setNomeProduto(e.target.value)}
                className={`w-full rounded-md border px-3 py-2 text-sm ${camposBaixos.has("nomeProduto") ? "border-amber-500 bg-amber-100" : "border-neutral-300"}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NUTRIENTES.map((n) => (
                <div key={n}>
                  <label className="mb-1 block text-xs font-medium">
                    {NOMES_NUTRIENTE[n]} ({UNIDADES_NUTRIENTE[n]})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={por100g[n] ?? ""}
                    onChange={(e) => setPor100g({ ...por100g, [n]: e.target.value === "" ? null : Number(e.target.value) })}
                    className={`w-full rounded-md border px-2 py-1.5 text-sm ${camposBaixos.has(n) ? "border-amber-500 bg-amber-100" : "border-neutral-300"}`}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-neutral-500">Valores por 100 g/mL — campos em destaque tiveram baixa confiança na leitura.</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Lactose</label>
                <select
                  value={lactose}
                  onChange={(e) => setLactose(e.target.value as any)}
                  className={`w-full rounded-md border px-3 py-2 text-sm ${camposBaixos.has("lactose") ? "border-amber-500 bg-amber-100" : "border-neutral-300"}`}
                >
                  <option value="NAO_CONTEM">Não contém</option>
                  <option value="CONTEM">Contém</option>
                  <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Glúten</label>
                <select
                  value={gluten}
                  onChange={(e) => setGluten(e.target.value as any)}
                  className={`w-full rounded-md border px-3 py-2 text-sm ${camposBaixos.has("gluten") ? "border-amber-500 bg-amber-100" : "border-neutral-300"}`}
                >
                  <option value="NAO_CONTEM">Não contém</option>
                  <option value="CONTEM">Contém</option>
                  <option value="RISCO_CONTAMINACAO_CRUZADA">Risco de contaminação cruzada</option>
                </select>
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Alergênicos — pré-marcados pela IA, confira</p>
              <div className={`grid grid-cols-1 gap-1 rounded-md p-2 sm:grid-cols-2 ${camposBaixos.has("alergenicos") ? "bg-amber-100" : ""}`}>
                {ALERGENICOS_OFICIAIS.map((a) => (
                  <label key={a} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={alergenicosMarcados[a] ?? false}
                      onChange={(e) => setAlergenicosMarcados({ ...alergenicosMarcados, [a]: e.target.checked })}
                    />
                    {a}
                  </label>
                ))}
              </div>
            </div>

            {sugestao.codigoBarrasLido.valor && (
              <p className="text-xs text-neutral-600">
                Código de barras lido: <strong>{sugestao.codigoBarrasLido.valor}</strong> (será validado ao confirmar).
              </p>
            )}

            {sugestao.observacoesDaLeitura && (
              <p className="text-xs italic text-neutral-600">Observações da IA: {sugestao.observacoesDaLeitura}</p>
            )}

            {avisos.length > 0 && (
              <div className="rounded-md bg-red-50 p-3 text-xs text-red-800">
                <p className="mb-1 font-semibold">Possíveis inconsistências — confira a foto antes de confirmar:</p>
                <ul className="list-inside list-disc space-y-0.5">
                  {avisos.map((a, i) => (
                    <li key={i}>{a.mensagem}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmar}
                disabled={salvando}
                className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {salvando ? "Salvando..." : "Confirmar e salvar"}
              </button>
              <button
                type="button"
                onClick={() => setSugestao(null)}
                className="rounded-md border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-50"
              >
                Descartar leitura
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
