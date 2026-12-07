import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { exigirUsuarioAutenticado } from "@/lib/auth";

const ROTULOS_STATUS: Record<string, string> = {
  RASCUNHO: "Rascunho",
  EM_REVISAO: "Em revisão",
  APROVADO: "Aprovado",
  PRECISA_REVISAR: "Precisa revisar",
};

export default async function ReceitasPage() {
  const usuario = await exigirUsuarioAutenticado();
  const isConsulta = usuario.perfil === "CONSULTA";

  const receitas = await prisma.receita.findMany({
    where: {
      ativo: true,
      ...(isConsulta ? { versaoAtual: { statusAprovacao: "APROVADO" } } : {}),
    },
    orderBy: { nome: "asc" },
    include: { versaoAtual: true },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Receitas</h1>
        <div className="flex gap-2">
          <a
            href="/api/export/excel"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Exportar Excel
          </a>
          {!isConsulta && (
            <Link
              href="/receitas/novo"
              className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              + Nova receita
            </Link>
          )}
        </div>
      </div>
      {isConsulta && (
        <p className="text-xs text-neutral-400">
          Seu perfil (Consulta) só vê receitas com rótulo aprovado.
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2">Nome</th>
              <th className="px-4 py-2">Tipo</th>
              <th className="px-4 py-2">Versão atual</th>
              <th className="px-4 py-2">Rótulo</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {receitas.map((r) => (
              <tr key={r.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-2 font-medium">{r.nome}</td>
                <td className="px-4 py-2 text-neutral-600">{r.tipo === "COCCAO" ? "Cocção" : "Montagem"}</td>
                <td className="px-4 py-2 text-neutral-600">v{r.versaoAtual?.numeroVersao ?? "—"}</td>
                <td className="px-4 py-2 text-neutral-600">
                  {r.versaoAtual ? ROTULOS_STATUS[r.versaoAtual.statusAprovacao] : "—"}
                </td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/receitas/${r.id}`} className="text-neutral-600 underline hover:text-neutral-900">
                    ver
                  </Link>
                </td>
              </tr>
            ))}
            {receitas.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-neutral-400">
                  Nenhuma receita cadastrada ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
