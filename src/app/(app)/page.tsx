import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const [totalIngredientes, totalReceitas] = await Promise.all([
    prisma.ingrediente.count({ where: { ativo: true } }),
    prisma.receita.count({ where: { ativo: true } }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Início</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/ingredientes"
          className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm hover:border-neutral-400"
        >
          <p className="text-2xl font-semibold">{totalIngredientes}</p>
          <p className="text-sm text-neutral-500">Ingredientes cadastrados</p>
        </Link>
        <Link
          href="/receitas"
          className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm hover:border-neutral-400"
        >
          <p className="text-2xl font-semibold">{totalReceitas}</p>
          <p className="text-sm text-neutral-500">Receitas cadastradas</p>
        </Link>
      </div>
    </div>
  );
}
