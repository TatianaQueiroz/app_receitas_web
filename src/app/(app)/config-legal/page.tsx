import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { atualizarConfigLegalAction } from "./actions";

export default async function ConfigLegalPage() {
  await exigirPerfil("ADMINISTRADOR");
  const linhas = await prisma.configLegal.findMany({ orderBy: { chave: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Regras legais centralizadas</h1>
        <p className="text-sm text-neutral-500">
          VDR, arredondamento, porções e limites da lupa frontal (IN 75/2020, RDC 429/2020). Editável sem
          mexer no código — cada alteração fica registrada no histórico.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2">Chave</th>
              <th className="px-4 py-2">Valor</th>
              <th className="px-4 py-2">Unidade</th>
              <th className="px-4 py-2">Norma de referência</th>
              <th className="px-4 py-2">Conferido em</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={linha.id} className="border-b border-neutral-100 last:border-0 align-top">
                <td className="px-4 py-2 font-mono text-xs">{linha.chave}</td>
                <td className="px-4 py-2">
                  <form action={atualizarConfigLegalAction} className="flex items-center gap-2">
                    <input type="hidden" name="chave" value={linha.chave} />
                    <input
                      name="valor"
                      defaultValue={linha.valor ?? ""}
                      placeholder={linha.valor === null ? "dado ausente" : undefined}
                      className={`w-28 rounded-md border px-2 py-1 text-sm ${
                        linha.valor === null ? "border-amber-300 bg-amber-50" : "border-neutral-300"
                      }`}
                    />
                    <button type="submit" className="text-xs text-neutral-500 underline hover:text-neutral-900">
                      salvar
                    </button>
                  </form>
                </td>
                <td className="px-4 py-2 text-neutral-600">{linha.unidade ?? "—"}</td>
                <td className="px-4 py-2 text-neutral-600">{linha.normaReferencia}</td>
                <td className="px-4 py-2 text-neutral-600">
                  {linha.dataVerificacao ? linha.dataVerificacao.toLocaleDateString("pt-BR") : "nunca"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
