// Chamada à IA de visão (Claude/Anthropic) para ler uma foto de tabela
// nutricional — Etapa 3.
//
// A chave fica só em variável de ambiente do servidor (nunca no navegador,
// nunca commitada). A saída é sempre validada pelo schema Zod antes de ser
// tratada como confiável — e, mesmo validada, é só uma SUGESTÃO: quem chama
// esta função decide o que fazer com o resultado (nunca é salva aqui).

import Anthropic from "@anthropic-ai/sdk";
import { NUTRIENTES } from "@/lib/calculo/constantes";
import { sugestaoLeituraIASchema, type SugestaoLeituraIA } from "./schema-sugestao";

export class ConfigIAAusenteError extends Error {
  constructor() {
    super("Leitura por IA não configurada: falta a variável de ambiente ANTHROPIC_API_KEY no servidor.");
    this.name = "ConfigIAAusenteError";
  }
}

export class RespostaIAInvalidaError extends Error {
  constructor(detalhe: string) {
    super(`A IA respondeu em um formato inesperado: ${detalhe}`);
    this.name = "RespostaIAInvalidaError";
  }
}

const MODELO_PADRAO = "claude-haiku-5-5";

export interface ResultadoLeituraIA {
  sugestao: SugestaoLeituraIA;
  modeloUsado: string;
  tokensEntrada: number;
  tokensSaida: number;
}

function obterCliente() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new ConfigIAAusenteError();
  return new Anthropic({ apiKey });
}

const NOME_FERRAMENTA = "registrar_leitura_rotulo";

function construirFerramenta() {
  const campoComConfianca = (tipoValor: object) => ({
    type: "object",
    properties: { valor: { ...tipoValor }, confianca: { type: "number", minimum: 0, maximum: 1 } },
    required: ["valor", "confianca"],
  });

  const propriedadesNutrientes = Object.fromEntries(
    NUTRIENTES.map((n) => [n, campoComConfianca({ type: ["number", "null"] })]),
  );

  return {
    name: NOME_FERRAMENTA,
    description:
      "Registra os dados lidos na foto de uma tabela de informação nutricional brasileira, com uma confiança (0 a 1) por campo.",
    input_schema: {
      type: "object" as const,
      properties: {
        nomeProduto: campoComConfianca({ type: ["string", "null"] }),
        pesoPorcaoG: campoComConfianca({ type: ["number", "null"] }),
        nutrientesPor100g: { type: "object", properties: propriedadesNutrientes, required: NUTRIENTES },
        nutrientesPorPorcao: { type: "object", properties: propriedadesNutrientes, required: NUTRIENTES },
        listaIngredientesTexto: campoComConfianca({ type: ["string", "null"] }),
        alergenicos: campoComConfianca({
          type: "array",
          items: {
            type: "object",
            properties: {
              alergenico: { type: "string" },
              status: { type: "string", enum: ["CONTEM", "RISCO_CONTAMINACAO_CRUZADA"] },
              derivado: { type: "boolean" },
            },
            required: ["alergenico", "status", "derivado"],
          },
        }),
        lactose: campoComConfianca({ type: "string", enum: ["CONTEM", "NAO_CONTEM", "RISCO_CONTAMINACAO_CRUZADA"] }),
        gluten: campoComConfianca({ type: "string", enum: ["CONTEM", "NAO_CONTEM", "RISCO_CONTAMINACAO_CRUZADA"] }),
        lactoseMgPor100g: campoComConfianca({ type: ["number", "null"] }),
        codigoBarrasLido: campoComConfianca({ type: ["string", "null"] }),
        observacoesDaLeitura: { type: ["string", "null"] },
      },
      required: [
        "nomeProduto",
        "pesoPorcaoG",
        "nutrientesPor100g",
        "nutrientesPorPorcao",
        "listaIngredientesTexto",
        "alergenicos",
        "lactose",
        "gluten",
        "lactoseMgPor100g",
        "codigoBarrasLido",
        "observacoesDaLeitura",
      ],
    },
  };
}

const PROMPT = `Você está lendo a foto de uma tabela de informação nutricional de um rótulo de alimento brasileiro (padrão RDC 429/2020 e IN 75/2020).

Extraia exatamente o que está escrito na foto — nunca estime, calcule ou complete um valor que não esteja legível. Se um campo não aparecer na foto ou estiver ilegível, use valor null e confiança baixa (perto de 0).

Para cada campo, informe uma confiança de 0 a 1:
- perto de 1: o texto está nítido e você tem certeza da leitura.
- perto de 0.5: está parcialmente legível, borrado, ou você está inferindo por contexto.
- perto de 0: não apareceu na foto ou está completamente ilegível.

Preste atenção especial a:
- Se a tabela tiver colunas "por 100 g/mL" E "por porção", preencha as duas. Se só tiver uma coluna, preencha essa e deixe a outra com valor null e confiança 0 (não calcule a outra multiplicando/dividindo).
- Alergênicos: liste cada um mencionado nos avisos "ALÉRGICOS: CONTÉM..." ou "PODE CONTER...", marcando status e se é "derivado de" ou o próprio alimento-fonte.
- Se houver um código de barras impresso com os números legíveis abaixo das barras, leia os dígitos impressos (não tente decodificar as barras visualmente) — nunca invente dígitos que não conseguir ler com nitidez.

Chame a ferramenta "${NOME_FERRAMENTA}" com o resultado. Não escreva texto fora da chamada da ferramenta.`;

/** Lê uma foto de tabela nutricional (bytes JPEG/PNG) e devolve uma sugestão estruturada. */
export async function lerRotuloNaFoto(imagemBytes: Buffer, mediaType: "image/jpeg" | "image/png"): Promise<ResultadoLeituraIA> {
  const client = obterCliente();
  const modelo = process.env.ANTHROPIC_MODEL_VISAO || MODELO_PADRAO;

  const resposta = await client.messages.create({
    model: modelo,
    max_tokens: 4096,
    tools: [construirFerramenta()],
    tool_choice: { type: "tool", name: NOME_FERRAMENTA },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: imagemBytes.toString("base64") } },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });

  const blocoFerramenta = resposta.content.find((b) => b.type === "tool_use");
  if (!blocoFerramenta || blocoFerramenta.type !== "tool_use") {
    throw new RespostaIAInvalidaError("a IA não chamou a ferramenta esperada.");
  }

  const avaliacao = sugestaoLeituraIASchema.safeParse(blocoFerramenta.input);
  if (!avaliacao.success) {
    throw new RespostaIAInvalidaError(avaliacao.error.issues.map((i) => i.path.join(".") + ": " + i.message).join("; "));
  }

  return {
    sugestao: avaliacao.data,
    modeloUsado: modelo,
    tokensEntrada: resposta.usage.input_tokens,
    tokensSaida: resposta.usage.output_tokens,
  };
}

/** Estima o custo em USD a partir dos preços configurados (nunca inventa um preço). */
export function estimarCustoUsd(tokensEntrada: number, tokensSaida: number): number | null {
  const precoEntrada = process.env.ANTHROPIC_PRECO_INPUT_POR_1M_USD;
  const precoSaida = process.env.ANTHROPIC_PRECO_OUTPUT_POR_1M_USD;
  if (!precoEntrada || !precoSaida) return null;
  return (tokensEntrada / 1_000_000) * Number(precoEntrada) + (tokensSaida / 1_000_000) * Number(precoSaida);
}
