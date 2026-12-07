"use client";

import { useState } from "react";

export interface IngredienteOpcao {
  id: string;
  nome: string;
}

interface Linha {
  ingredienteId: string;
  quantidade: string;
  unidade: "g" | "kg" | "ml" | "l" | "unidade";
  retencaoNutrientesPct: string;
}

export function SeletorIngredientes({
  opcoes,
  valoresIniciais,
}: {
  opcoes: IngredienteOpcao[];
  valoresIniciais?: Linha[];
}) {
  const [linhas, setLinhas] = useState<Linha[]>(
    valoresIniciais && valoresIniciais.length > 0
      ? valoresIniciais
      : [{ ingredienteId: opcoes[0]?.id ?? "", quantidade: "", unidade: "g", retencaoNutrientesPct: "100" }],
  );

  function adicionar() {
    setLinhas((l) => [
      ...l,
      { ingredienteId: opcoes[0]?.id ?? "", quantidade: "", unidade: "g", retencaoNutrientesPct: "100" },
    ]);
  }
  function remover(i: number) {
    setLinhas((l) => l.filter((_, idx) => idx !== i));
  }
  function atualizar(i: number, campo: keyof Linha, valor: string) {
    setLinhas((l) => l.map((linha, idx) => (idx === i ? { ...linha, [campo]: valor } : linha)));
  }

  const json = JSON.stringify(
    linhas
      .filter((l) => l.ingredienteId && l.quantidade)
      .map((l) => ({
        ingredienteId: l.ingredienteId,
        quantidade: Number(l.quantidade),
        unidade: l.unidade,
        retencaoNutrientesPct: Number(l.retencaoNutrientesPct || "100"),
      })),
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name="ingredientesJson" value={json} />
      {linhas.map((linha, i) => (
        <div key={i} className="grid grid-cols-12 gap-2">
          <select
            className="col-span-5 rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
            value={linha.ingredienteId}
            onChange={(e) => atualizar(i, "ingredienteId", e.target.value)}
          >
            {opcoes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          </select>
          <input
            className="col-span-2 rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
            type="number"
            step="0.01"
            placeholder="Qtd."
            value={linha.quantidade}
            onChange={(e) => atualizar(i, "quantidade", e.target.value)}
          />
          <select
            className="col-span-2 rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
            value={linha.unidade}
            onChange={(e) => atualizar(i, "unidade", e.target.value)}
          >
            <option value="g">g</option>
            <option value="kg">kg</option>
            <option value="ml">mL</option>
            <option value="l">L</option>
            <option value="unidade">unidade</option>
          </select>
          <input
            className="col-span-2 rounded-md border border-neutral-300 px-2 py-1.5 text-sm"
            type="number"
            step="1"
            title="Retenção de nutrientes (%)"
            value={linha.retencaoNutrientesPct}
            onChange={(e) => atualizar(i, "retencaoNutrientesPct", e.target.value)}
          />
          <button
            type="button"
            onClick={() => remover(i)}
            className="col-span-1 text-sm text-neutral-400 hover:text-red-600"
          >
            remover
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={adicionar}
        className="text-sm text-neutral-600 underline hover:text-neutral-900"
      >
        + adicionar ingrediente
      </button>
      <p className="text-xs text-neutral-400">
        Quantidade na unidade que preferir (g, kg, mL, L ou unidade) — o app converte para gramas
        automaticamente. Retenção de nutrientes padrão: 100%.
      </p>
    </div>
  );
}
