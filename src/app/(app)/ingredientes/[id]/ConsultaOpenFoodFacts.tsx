"use client";

import { useState, useTransition } from "react";
import { consultarOpenFoodFactsAction } from "./actions";
import type { SugestaoOpenFoodFacts } from "@/lib/externos/open-food-facts";

/** Botão "Consultar Open Food Facts" + painel de sugestão (nunca salva nada sozinho). */
export function ConsultaOpenFoodFacts({ codigoBarrasAtual }: { codigoBarrasAtual: string | null }) {
  const [codigo, setCodigo] = useState(codigoBarrasAtual ?? "");
  const [sugestao, setSugestao] = useState<SugestaoOpenFoodFacts | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function consultar() {
    setErro(null);
    setSugestao(null);
    iniciar(async () => {
      try {
        const resultado = await consultarOpenFoodFactsAction(codigo);
        setSugestao(resultado);
      } catch (e: any) {
        setErro(e?.message ?? "Erro ao consultar Open Food Facts.");
      }
    });
  }

  return (
    <div className="space-y-3 rounded-md border border-neutral-200 p-4">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">Código de barras (EAN-13)</label>
          <input
            name="codigoBarras"
            form="form-ingrediente"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={consultar}
          disabled={pendente || !codigo}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-50 disabled:opacity-50"
        >
          {pendente ? "Consultando..." : "Consultar Open Food Facts"}
        </button>
      </div>

      {erro && <p className="text-sm text-red-700">{erro}</p>}

      {sugestao && !sugestao.encontrado && (
        <p className="text-sm text-neutral-500">Nenhum produto encontrado no Open Food Facts para este código.</p>
      )}

      {sugestao?.encontrado && (
        <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">
          <p className="mb-2 font-semibold">⚠️ Dado colaborativo (Open Food Facts) — confira antes de usar:</p>
          <p>
            <strong>Produto:</strong> {sugestao.nomeProduto ?? "—"} {sugestao.quantidadeTexto ? `(${sugestao.quantidadeTexto})` : ""}
          </p>
          {sugestao.nutrientesPor100g && (
            <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3">
              <li>Energia: {sugestao.nutrientesPor100g.energiaKcal ?? "—"} kcal</li>
              <li>Carboidratos: {sugestao.nutrientesPor100g.carboidratosG ?? "—"} g</li>
              <li>Açúcares: {sugestao.nutrientesPor100g.acucaresTotaisG ?? "—"} g</li>
              <li>Proteínas: {sugestao.nutrientesPor100g.proteinaG ?? "—"} g</li>
              <li>Gorduras totais: {sugestao.nutrientesPor100g.gordurasTotaisG ?? "—"} g</li>
              <li>Gorduras saturadas: {sugestao.nutrientesPor100g.gordurasSaturadasG ?? "—"} g</li>
              <li>Fibra: {sugestao.nutrientesPor100g.fibraG ?? "—"} g</li>
              <li>Sódio: {sugestao.nutrientesPor100g.sodioMg?.toFixed(0) ?? "—"} mg</li>
            </ul>
          )}
          <p className="mt-2 text-xs text-blue-700">
            Açúcares adicionados não existem nessa base — preencha manualmente a partir do rótulo físico se precisar
            declarar.
          </p>
          {sugestao.avisoAlergenicos && (
            <p className="mt-1 text-xs text-blue-700">Alergênicos reportados: {sugestao.avisoAlergenicos}</p>
          )}
          <p className="mt-2 text-xs text-blue-700">
            Preencha manualmente os campos de informação nutricional abaixo com estes valores se confirmar que estão
            corretos — nada é copiado automaticamente.
          </p>
        </div>
      )}
    </div>
  );
}
