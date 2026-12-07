import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { salvarDadosEmpresaAction } from "./actions";

export default async function EmpresaPage() {
  await exigirPerfil("ADMINISTRADOR");
  const dados = await prisma.dadosEmpresa.findFirst();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Configurações da empresa</h1>
      <p className="text-sm text-neutral-500">
        Usados na identificação do fabricante no rótulo (RDC Anvisa nº 727/2022, Art. 7º, IX e Art. 29).
      </p>
      <form action={salvarDadosEmpresaAction} className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
        <div>
          <label className="mb-1 block text-sm font-medium">Razão social</label>
          <input name="razaoSocial" defaultValue={dados?.razaoSocial ?? ""} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">CNPJ</label>
          <input name="cnpj" defaultValue={dados?.cnpj ?? ""} className="w-full max-w-xs rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          <p className="mt-1 text-xs text-neutral-400">
            Dado de boa prática pedido aqui; a pesquisa confirmada em 2026-12-06 não localizou a palavra "CNPJ" no
            texto literal do Art. 29 (que exige nome/razão social, endereço completo, país e município de origem).
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Endereço completo</label>
          <textarea name="endereco" defaultValue={dados?.endereco ?? ""} rows={2} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">País de origem</label>
          <input name="paisOrigem" defaultValue={dados?.paisOrigem ?? "Brasil"} className="w-full max-w-xs rounded-md border border-neutral-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
          Salvar
        </button>
      </form>
    </div>
  );
}
