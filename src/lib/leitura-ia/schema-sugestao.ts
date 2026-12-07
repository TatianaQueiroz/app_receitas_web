// Formato da sugestão que a IA de visão devolve ao ler a foto de uma tabela
// nutricional — Etapa 3. Validado com Zod porque é saída de um modelo de
// linguagem: nunca confiar na estrutura sem checar.
//
// Cada campo relevante vem acompanhado de uma confiança (0 a 1) para que a
// tela destaque o que a IA "não teve certeza" — a leitura inteira é sempre
// uma sugestão, nunca salva sem confirmação humana (ver actions.ts).

import { z } from "zod";
import { NUTRIENTES } from "../calculo/constantes";

const campoComConfianca = <T extends z.ZodTypeAny>(schemaValor: T) =>
  z.object({ valor: schemaValor.nullable(), confianca: z.number().min(0).max(1) });

const nutrientesSchema = z.object(
  Object.fromEntries(NUTRIENTES.map((n) => [n, campoComConfianca(z.number())])) as Record<
    (typeof NUTRIENTES)[number],
    ReturnType<typeof campoComConfianca<z.ZodNumber>>
  >,
);

export const alergenicoLidoSchema = z.object({
  alergenico: z.string(),
  status: z.enum(["CONTEM", "RISCO_CONTAMINACAO_CRUZADA"]),
  derivado: z.boolean(),
});

export const sugestaoLeituraIASchema = z.object({
  nomeProduto: campoComConfianca(z.string()),
  pesoPorcaoG: campoComConfianca(z.number()),
  nutrientesPor100g: nutrientesSchema,
  nutrientesPorPorcao: nutrientesSchema,
  listaIngredientesTexto: campoComConfianca(z.string()),
  alergenicos: campoComConfianca(z.array(alergenicoLidoSchema)),
  lactose: campoComConfianca(z.enum(["CONTEM", "NAO_CONTEM", "RISCO_CONTAMINACAO_CRUZADA"])),
  gluten: campoComConfianca(z.enum(["CONTEM", "NAO_CONTEM", "RISCO_CONTAMINACAO_CRUZADA"])),
  lactoseMgPor100g: campoComConfianca(z.number()),
  codigoBarrasLido: campoComConfianca(z.string()),
  observacoesDaLeitura: z.string().nullable(),
});

export type SugestaoLeituraIA = z.infer<typeof sugestaoLeituraIASchema>;

/** Limiar abaixo do qual um campo é destacado como "baixa confiança" na tela. */
export const LIMIAR_BAIXA_CONFIANCA = 0.7;

export function camposBaixaConfianca(sugestao: SugestaoLeituraIA): string[] {
  const baixos: string[] = [];
  const checar = (nome: string, confianca: number) => {
    if (confianca < LIMIAR_BAIXA_CONFIANCA) baixos.push(nome);
  };
  checar("nomeProduto", sugestao.nomeProduto.confianca);
  checar("pesoPorcaoG", sugestao.pesoPorcaoG.confianca);
  for (const n of NUTRIENTES) checar(n, sugestao.nutrientesPor100g[n].confianca);
  checar("listaIngredientesTexto", sugestao.listaIngredientesTexto.confianca);
  checar("alergenicos", sugestao.alergenicos.confianca);
  checar("lactose", sugestao.lactose.confianca);
  checar("gluten", sugestao.gluten.confianca);
  if (sugestao.codigoBarrasLido.valor) checar("codigoBarrasLido", sugestao.codigoBarrasLido.confianca);
  return baixos;
}
