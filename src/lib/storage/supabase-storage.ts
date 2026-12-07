// Upload de fotos (ingrediente / tabela nutricional) para o Supabase
// Storage — Etapa 3.
//
// Usa a Service Role Key (nunca exposta ao navegador) porque o upload
// acontece sempre em Server Action/Route Handler, nunca direto do cliente.

import { createClient } from "@supabase/supabase-js";

export class ConfigStorageAusenteError extends Error {
  constructor() {
    super(
      "Armazenamento de fotos não configurado: faltam as variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no servidor.",
    );
    this.name = "ConfigStorageAusenteError";
  }
}

const BUCKET = "fotos-receitas";

function obterCliente() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new ConfigStorageAusenteError();
  return createClient(url, chave, { auth: { persistSession: false } });
}

export const TIPOS_IMAGEM_ACEITOS = ["image/jpeg", "image/png"] as const;
export const TAMANHO_MAXIMO_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB antes de comprimir

export class ArquivoInvalidoError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ArquivoInvalidoError";
  }
}

export function validarArquivoImagem(tipo: string, tamanhoBytes: number) {
  if (!TIPOS_IMAGEM_ACEITOS.includes(tipo as any)) {
    throw new ArquivoInvalidoError(`Tipo de arquivo não aceito (${tipo}). Envie uma foto em JPG ou PNG.`);
  }
  if (tamanhoBytes > TAMANHO_MAXIMO_UPLOAD_BYTES) {
    throw new ArquivoInvalidoError(
      `Arquivo muito grande (${(tamanhoBytes / 1024 / 1024).toFixed(1)} MB). O limite é ${TAMANHO_MAXIMO_UPLOAD_BYTES / 1024 / 1024} MB.`,
    );
  }
}

/** Envia um buffer de imagem já comprimida (ver comprimirImagem) e devolve a URL pública. */
export async function enviarFoto(caminho: string, bytes: Buffer, contentType: string): Promise<string> {
  const supabase = obterCliente();
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, bytes, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(`Falha ao enviar foto para o armazenamento: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
  return data.publicUrl;
}
