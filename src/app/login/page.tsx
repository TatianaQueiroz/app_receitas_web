import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; erro?: string }>;
}) {
  const { callbackUrl, erro } = await searchParams;

  async function entrar(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "");
    const senha = String(formData.get("senha") ?? "");
    const destino = String(formData.get("callbackUrl") ?? "/");
    try {
      await signIn("credentials", { email, senha, redirectTo: destino });
    } catch (e) {
      if (e instanceof AuthError) {
        redirect(`/login?erro=1&callbackUrl=${encodeURIComponent(destino)}`);
      }
      throw e;
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Receitas — Irmãos Kehdi</h1>
        <p className="mb-6 text-sm text-neutral-500">Entre com seu e-mail e senha.</p>

        {erro && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            E-mail ou senha inválidos.
          </p>
        )}

        <form action={entrar} className="space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/"} />
          <div>
            <label className="mb-1 block text-sm font-medium">E-mail</label>
            <input
              name="email"
              type="email"
              required
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Senha</label>
            <input
              name="senha"
              type="password"
              required
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Entrar
          </button>
        </form>
      </div>
    </main>
  );
}
