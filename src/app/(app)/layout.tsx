import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const usuario = session.user as any;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="font-semibold">
              Receitas
            </Link>
            <Link href="/ingredientes" className="text-neutral-600 hover:text-neutral-900">
              Ingredientes
            </Link>
            <Link href="/receitas" className="text-neutral-600 hover:text-neutral-900">
              Receitas
            </Link>
            {usuario.perfil === "ADMINISTRADOR" && (
              <>
                <Link href="/usuarios" className="text-neutral-600 hover:text-neutral-900">
                  Usuários
                </Link>
                <Link href="/config-legal" className="text-neutral-600 hover:text-neutral-900">
                  Regras legais
                </Link>
                <Link href="/empresa" className="text-neutral-600 hover:text-neutral-900">
                  Empresa
                </Link>
              </>
            )}
          </nav>
          <div className="flex items-center gap-3 text-sm text-neutral-600">
            <span>
              {usuario.name} · <span className="font-medium">{usuario.perfil}</span>
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button className="text-neutral-500 underline hover:text-neutral-800">Sair</button>
            </form>
          </div>
        </div>
      </header>

      <div className="bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
        ⚠️ Os resultados nutricionais e de rótulo deste app são PROVISÓRIOS e devem ser validados pelo
        responsável técnico ou nutricionista antes do uso comercial.
      </div>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">{children}</main>
    </div>
  );
}
