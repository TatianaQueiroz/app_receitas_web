import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { convidarUsuario, desativarUsuario } from "./actions";

export default async function UsuariosPage() {
  await exigirPerfil("ADMINISTRADOR");
  const usuarios = await prisma.usuario.findMany({ orderBy: { nome: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Usuários</h1>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-neutral-500">Convidar novo usuário</h2>
        <form action={convidarUsuario} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Nome</label>
            <input name="nome" required className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">E-mail</label>
            <input name="email" type="email" required className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Perfil</label>
            <select name="perfil" className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm">
              <option value="CONSULTA">Consulta</option>
              <option value="EDITOR">Editor</option>
              <option value="APROVADOR">Aprovador</option>
              <option value="ADMINISTRADOR">Administrador</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Senha provisória (8+ caracteres)</label>
            <input name="senhaProvisoria" type="text" required minLength={8} className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm" />
            <p className="mt-1 text-xs text-neutral-400">Peça para a pessoa trocar a senha no primeiro acesso.</p>
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="podeVerCusto" />
            Liberar visualização de custos mesmo sendo perfil Consulta
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
              Convidar
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2">Nome</th>
              <th className="px-4 py-2">E-mail</th>
              <th className="px-4 py-2">Perfil</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-2 font-medium">{u.nome}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2">{u.perfil}</td>
                <td className="px-4 py-2">{u.ativo ? "Ativo" : "Desativado"}</td>
                <td className="px-4 py-2 text-right">
                  {u.ativo && (
                    <form action={async () => {
                      "use server";
                      await desativarUsuario(u.id);
                    }}>
                      <button className="text-neutral-500 underline hover:text-red-600">desativar</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
