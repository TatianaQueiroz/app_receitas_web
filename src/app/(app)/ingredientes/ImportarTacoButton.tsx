"use client";

import { useState, useTransition } from "react";
import { importarTacoAction } from "./actions";

export function ImportarTacoButton() {
  const [resultado, setResultado] = useState<{ criados: string[]; jaExistentes: string[] } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function importar() {
    setErro(null);
    setResultado(null);
    iniciar(async () => {
      try {
        setResultado(await importarTacoAction());
      } catch (e: any) {
        setErro(e?.message ?? "Erro ao importar da TACO.");
      }
    });
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={importar}
        disabled={pendente}
        className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-50 disabled:opacity-50"
      >
        {pendente ? "Importando..." : "Importar ingredientes da TACO"}
      </button>
      {erro && <p className="mt-1 text-xs text-red-700">{erro}</p>}
      {resultado && (
        <p className="mt-1 text-xs text-neutral-500">
          {resultado.criados.length} novo(s) importado(s)
          {resultado.jaExistentes.length > 0 ? `, ${resultado.jaExistentes.length} já existiam` : ""}.
        </p>
      )}
    </div>
  );
}
