// Compressão/redimensionamento de fotos antes de enviar ao armazenamento —
// Etapa 3. Fotos de celular costumam vir enormes (4000x3000+); não há
// necessidade dessa resolução nem para a ficha técnica nem para a IA ler a
// tabela nutricional.

import sharp from "sharp";

const LARGURA_MAXIMA_PX = 1600;
const QUALIDADE_JPEG = 82;

export interface ImagemComprimida {
  bytes: Buffer;
  contentType: "image/jpeg";
  extensao: "jpg";
}

/** Redimensiona (mantendo proporção, nunca aumenta) e recomprime como JPEG. */
export async function comprimirImagem(entrada: Buffer): Promise<ImagemComprimida> {
  const bytes = await sharp(entrada)
    .rotate() // aplica a orientação EXIF (fotos de celular) antes de qualquer coisa
    .resize({ width: LARGURA_MAXIMA_PX, withoutEnlargement: true })
    .jpeg({ quality: QUALIDADE_JPEG })
    .toBuffer();

  return { bytes, contentType: "image/jpeg", extensao: "jpg" };
}
