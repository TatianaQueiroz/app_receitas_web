import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

export type PerfilUsuario = "ADMINISTRADOR" | "APROVADOR" | "EDITOR" | "CONSULTA";

/** Checagens de autorização usadas nas Server Actions e rotas. Lançam erro
 * (nunca falham em silêncio) quando o usuário não tem permissão. */
export class SemPermissaoError extends Error {
  constructor(mensagem = "Você não tem permissão para esta ação.") {
    super(mensagem);
    this.name = "SemPermissaoError";
  }
}

export async function exigirUsuarioAutenticado() {
  const session = await auth();
  if (!session?.user) throw new SemPermissaoError("É necessário entrar com seu usuário.");
  return session.user as { id: string; perfil: PerfilUsuario; podeVerCusto: boolean; email: string; name: string };
}

export async function exigirPerfil(...perfis: PerfilUsuario[]) {
  const usuario = await exigirUsuarioAutenticado();
  if (!perfis.includes(usuario.perfil)) {
    throw new SemPermissaoError("Seu perfil não tem acesso a esta ação.");
  }
  return usuario;
}

export async function exigirPodeVerCusto() {
  const usuario = await exigirUsuarioAutenticado();
  const podeVer = usuario.perfil === "ADMINISTRADOR" || usuario.perfil === "EDITOR" || usuario.podeVerCusto;
  if (!podeVer) throw new SemPermissaoError("Seu perfil não tem acesso a informações de custo.");
  return usuario;
}
