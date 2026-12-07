import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { exigirUsuarioAutenticado } from "@/lib/auth";
import { ImportarTacoButton } from "./ImportarTacoButton";

export default async function IngredientesPage() {
  const usuario = await exigirUsuarioAutenticado();
  const ingredientes = await prisma.ingrediente.findMany({
    where: { ativo: true },
    include: { nutrientes: true },
    orderBy: { nome: "asc" },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Ingredientes</h1>
        <div className="flex items-center gap-3">
          {usuario.perfil === "ADMINISTRADOR" && <ImportarTacoButton />}
          <Link
            href="/ingredientes/novo"
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            + Novo ingrediente
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2">Nome</th>
              <th className="px-4 py-2">Categoria</th>
              <th className="px-4 py-2">Preço de compra</th>
              <th className="px-4 py-2">Origem nutricional</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {ingredientes.map((ing) => {
              const faltamDados = !ing.nutrientes || Object.entries(ing.nutrientes).some(
                ([k, v]) => k.endsWith("G") || k.endsWith("Kcal") || k.endsWith("Mg") ? v == null : false,
              );
              return (
                <tr key={ing.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-2 font-medium">{ing.nome}</td>
                  <td className="px-4 py-2 text-neutral-600">{ing.categoria ?? "—"}</td>
                  <td className="px-4 py-2">
                    R$ {Number(ing.precoCompra).toFixed(2)} / {ing.unidadeCompra.toLowerCase()}
                  </td>
                  <td className="px-4 py-2">
                    {faltamDados ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        dado ausente
                      </span>
                    ) : (
                      <span className="text-neutral-600">{ing.nutrientes?.origem}</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Link href={`/ingredientes/${ing.id}`} className="text-neutral-600 underline hover:text-neutral-900">
                      editar
                    </Link>
                  </td>
                </tr>
              );
            })}
            {ingredientes.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-neutral-400">
                  Nenhum ingrediente cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
