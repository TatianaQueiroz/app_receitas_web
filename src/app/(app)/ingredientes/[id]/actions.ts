"use server";

import { prisma } from "@/lib/prisma";
import { exigirPerfil } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { invalidarReceitasPorIngrediente } from "@/lib/receitas/repositorio";
import { ALERGENICOS_OFICIAIS } from "@/lib/rotulo/constantes";
import { validarEAN13 } from "@/lib/codigo-barras/ean13";
import { comprimirImagem } from "@/lib/storage/comprimir-imagem";
import { validarArquivoImagem, enviarFoto } from "@/lib/storage/supabase-storage";
import { consultarOpenFoodFacts, type SugestaoOpenFoodFacts } from "@/lib/externos/open-food-facts";
import { lerRotuloNaFoto, estimarCustoUsd } from "@/lib/leitura-ia/claude-vision";
import { sugestaoLeituraIASchema, type SugestaoLeituraIA } from "@/lib/leitura-ia/schema-sugestao";
import { NUTRIENTES } from "@/lib/calculo/constantes";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function num(formData: FormData, campo: string): number | null {
  const v = formData.get(campo);
  if (v === null || v === "") return null;
  return Number(v);
}
function str(formData: FormData, campo: string): string | null {
  const v = formData.get(campo);
  if (v === null || v === "") return null;
  return String(v);
}

export async function atualizarIngrediente(ingredienteId: string, formData: FormData) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const atual = await prisma.ingrediente.findUniqueOrThrow({
    where: { id: ingredienteId },
    include: { nutrientes: true },
  });

  const novoPreco = num(formData, "precoCompra");
  const dataPreco = str(formData, "dataPreco");
  const lactoseStatus = (str(formData, "lactose") ?? "NAO_CONTEM") as any;
  const gluten = (str(formData, "gluten") ?? "NAO_CONTEM") as any;
  const novosNutrientes = {
    energiaKcal: num(formData, "energiaKcal"),
    carboidratosG: num(formData, "carboidratosG"),
    acucaresTotaisG: num(formData, "acucaresTotaisG"),
    acucaresAdicionadosG: num(formData, "acucaresAdicionadosG"),
    proteinaG: num(formData, "proteinaG"),
    gordurasTotaisG: num(formData, "gordurasTotaisG"),
    gordurasSaturadasG: num(formData, "gordurasSaturadasG"),
    gordurasTransG: num(formData, "gordurasTransG"),
    fibraG: num(formData, "fibraG"),
    sodioMg: num(formData, "sodioMg"),
    lactoseMgPor100g: num(formData, "lactoseMgPor100g"),
    origem: (str(formData, "origem") ?? "MANUAL") as any,
    dataConferencia: new Date(),
  };

  const nutrientesMudaram =
    !atual.nutrientes ||
    (Object.keys(novosNutrientes) as (keyof typeof novosNutrientes)[]).some(
      (k) => k !== "dataConferencia" && k !== "origem" && String(novosNutrientes[k] ?? "") !== String((atual.nutrientes as any)?.[k] ?? ""),
    );

  const alergenicosSelecionados = ALERGENICOS_OFICIAIS.filter((a) => formData.get(`alergenico__${a}`) === "on").map(
    (a) => ({ alergenico: a, derivado: formData.get(`alergenico_derivado__${a}`) === "on" }),
  );

  const codigoBarrasInformado = str(formData, "codigoBarras");
  let codigoBarras: string | null = null;
  if (codigoBarrasInformado) {
    const validacao = validarEAN13(codigoBarrasInformado);
    if (!validacao.valido) {
      throw new Error(`Código de barras inválido: ${validacao.motivo}`);
    }
    codigoBarras = validacao.codigoNormalizado;
  }

  await prisma.$transaction(async (tx) => {
    await tx.ingrediente.update({
      where: { id: ingredienteId },
      data: {
        nome: String(formData.get("nome")),
        categoria: str(formData, "categoria"),
        precoCompra: novoPreco ?? atual.precoCompra,
        dataPreco: dataPreco ? new Date(dataPreco) : atual.dataPreco,
        fornecedor: str(formData, "fornecedor"),
        codigoBarras,
        pesoUnidadeG: num(formData, "pesoUnidadeG"),
        densidadeGPorMl: num(formData, "densidadeGPorMl"),
        fatorCorrecao: num(formData, "fatorCorrecao") ?? 1,
        perdaLimpezaPct: num(formData, "perdaLimpezaPct") ?? 0,
        lactose: lactoseStatus,
        gluten,
        nutrientes: { upsert: { create: novosNutrientes, update: novosNutrientes } },
      },
    });

    await tx.ingredienteAlergenico.deleteMany({ where: { ingredienteId } });
    if (alergenicosSelecionados.length > 0) {
      await tx.ingredienteAlergenico.createMany({
        data: alergenicosSelecionados.map((a) => ({
          ingredienteId,
          alergenico: a.alergenico,
          status: "CONTEM",
          derivado: a.derivado,
        })),
      });
    }

    if (novoPreco !== null && Number(atual.precoCompra) !== novoPreco) {
      await tx.historicoPreco.create({
        data: { ingredienteId, precoCompra: novoPreco, dataPreco: dataPreco ? new Date(dataPreco) : new Date() },
      });
      await registrarAuditoria(
        {
          usuarioId: usuario.id,
          tabela: "ingredientes",
          registroId: ingredienteId,
          acao: "editar",
          campo: "precoCompra",
          valorAntigo: String(atual.precoCompra),
          valorNovo: String(novoPreco),
        },
        tx,
      );
    }

    if (atual.nutrientes) {
      await registrarAuditoria(
        {
          usuarioId: usuario.id,
          tabela: "ingrediente_nutrientes",
          registroId: atual.nutrientes.id,
          acao: "editar",
        },
        tx,
      );
    }
  });

  // Etapa 2: preço ou nutrientes alterados invalidam a aprovação das
  // receitas (versão atual) que usam este ingrediente.
  const precoMudou = novoPreco !== null && Number(atual.precoCompra) !== novoPreco;
  if (precoMudou || nutrientesMudaram) {
    const motivo =
      precoMudou && nutrientesMudaram
        ? `Preço e dados nutricionais de "${atual.nome}" foram alterados`
        : precoMudou
          ? `Preço de "${atual.nome}" foi alterado`
          : `Dados nutricionais de "${atual.nome}" foram alterados`;
    await invalidarReceitasPorIngrediente(ingredienteId, motivo, usuario.id);
  }

  revalidatePath("/ingredientes");
  redirect("/ingredientes");
}

// ---------------------------------------------------------------------------
// Etapa 3: fotos
// ---------------------------------------------------------------------------

export type TipoFotoIngrediente = "INGREDIENTE" | "ROTULO";

export async function enviarFotoIngredienteAction(
  ingredienteId: string,
  tipo: TipoFotoIngrediente,
  formData: FormData,
) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const arquivo = formData.get("foto");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    throw new Error("Selecione uma foto (JPG ou PNG) antes de enviar.");
  }

  validarArquivoImagem(arquivo.type, arquivo.size);
  const bytesOriginais = Buffer.from(await arquivo.arrayBuffer());
  const { bytes, contentType, extensao } = await comprimirImagem(bytesOriginais);

  const caminho = `ingredientes/${ingredienteId}/${tipo.toLowerCase()}-${Date.now()}.${extensao}`;
  const url = await enviarFoto(caminho, bytes, contentType);

  const campo = tipo === "INGREDIENTE" ? "fotoIngredienteUrl" : "fotoRotuloUrl";
  await prisma.ingrediente.update({ where: { id: ingredienteId }, data: { [campo]: url } });

  await registrarAuditoria({
    usuarioId: usuario.id,
    tabela: "ingredientes",
    registroId: ingredienteId,
    acao: "editar",
    campo,
    valorNovo: url,
  });

  revalidatePath(`/ingredientes/${ingredienteId}`);
}

// ---------------------------------------------------------------------------
// Etapa 3: Open Food Facts (sempre "dado colaborativo, confirmar")
// ---------------------------------------------------------------------------

export async function consultarOpenFoodFactsAction(codigoBarras: string): Promise<SugestaoOpenFoodFacts> {
  await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const validacao = validarEAN13(codigoBarras);
  if (!validacao.valido) {
    throw new Error(`Código de barras inválido: ${validacao.motivo}`);
  }
  return consultarOpenFoodFacts(validacao.codigoNormalizado);
}

// ---------------------------------------------------------------------------
// Etapa 3: leitura assistida da tabela nutricional por IA
// ---------------------------------------------------------------------------

const LIMITE_LEITURAS_IA_POR_DIA = Number(process.env.LEITURA_IA_LIMITE_DIARIO_POR_USUARIO ?? 20);

export interface ResultadoAcaoLeituraIA {
  sugestao: SugestaoLeituraIA;
}

/** Lê a foto do rótulo já enviada (fotoRotuloUrl) com IA e devolve a sugestão — NUNCA salva nada. */
export async function lerRotuloComIAAction(ingredienteId: string): Promise<ResultadoAcaoLeituraIA> {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const ingrediente = await prisma.ingrediente.findUniqueOrThrow({ where: { id: ingredienteId } });
  if (!ingrediente.fotoRotuloUrl) {
    throw new Error("Envie a foto da tabela nutricional antes de pedir a leitura por IA.");
  }

  const desde = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const usoHoje = await prisma.leituraRotuloIA.count({ where: { usuarioId: usuario.id, criadoEm: { gte: desde } } });
  if (usoHoje >= LIMITE_LEITURAS_IA_POR_DIA) {
    throw new Error(
      `Limite de ${LIMITE_LEITURAS_IA_POR_DIA} leituras por IA nas últimas 24h atingido para o seu usuário. Tente novamente mais tarde ou peça a um Administrador para ajustar o limite.`,
    );
  }

  const respostaFoto = await fetch(ingrediente.fotoRotuloUrl);
  if (!respostaFoto.ok) throw new Error("Não foi possível baixar a foto da tabela nutricional para leitura.");
  const bytes = Buffer.from(await respostaFoto.arrayBuffer());
  const mediaType = respostaFoto.headers.get("content-type")?.includes("png") ? "image/png" : "image/jpeg";

  try {
    const resultado = await lerRotuloNaFoto(bytes, mediaType);
    await prisma.leituraRotuloIA.create({
      data: {
        usuarioId: usuario.id,
        ingredienteId,
        sucesso: true,
        modeloUsado: resultado.modeloUsado,
        tokensEntrada: resultado.tokensEntrada,
        tokensSaida: resultado.tokensSaida,
        custoUsdEstimado: estimarCustoUsd(resultado.tokensEntrada, resultado.tokensSaida),
      },
    });
    return { sugestao: resultado.sugestao };
  } catch (erro: any) {
    await prisma.leituraRotuloIA.create({
      data: { usuarioId: usuario.id, ingredienteId, sucesso: false, mensagemErro: String(erro?.message ?? erro) },
    });
    throw erro;
  }
}

export interface ConfirmacaoLeituraIA {
  nomeProduto?: string | null;
  nutrientesPor100g: Record<(typeof NUTRIENTES)[number], number | null>;
  lactoseMgPor100g: number | null;
  lactose: "CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA";
  gluten: "CONTEM" | "NAO_CONTEM" | "RISCO_CONTAMINACAO_CRUZADA";
  alergenicos: { alergenico: string; derivado: boolean }[];
  codigoBarras?: string | null;
}

/** Salva a leitura por IA DEPOIS da confirmação explícita do usuário. Nunca é chamada automaticamente. */
export async function confirmarLeituraIAAction(ingredienteId: string, confirmacao: ConfirmacaoLeituraIA) {
  const usuario = await exigirPerfil("ADMINISTRADOR", "EDITOR");
  const atual = await prisma.ingrediente.findUniqueOrThrow({
    where: { id: ingredienteId },
    include: { nutrientes: true },
  });

  let codigoBarras: string | null = atual.codigoBarras;
  if (confirmacao.codigoBarras) {
    const validacao = validarEAN13(confirmacao.codigoBarras);
    if (!validacao.valido) {
      throw new Error(`Código de barras lido é inválido e foi descartado: ${validacao.motivo}`);
    }
    codigoBarras = validacao.codigoNormalizado;
  }

  await prisma.$transaction(async (tx) => {
    await tx.ingrediente.update({
      where: { id: ingredienteId },
      data: {
        nome: confirmacao.nomeProduto || atual.nome,
        codigoBarras,
        lactose: confirmacao.lactose,
        gluten: confirmacao.gluten,
        nutrientes: {
          upsert: {
            create: {
              ...confirmacao.nutrientesPor100g,
              lactoseMgPor100g: confirmacao.lactoseMgPor100g,
              origem: "ROTULO_FOTO_IA",
              dataConferencia: new Date(),
              confirmadoPorId: usuario.id,
            },
            update: {
              ...confirmacao.nutrientesPor100g,
              lactoseMgPor100g: confirmacao.lactoseMgPor100g,
              origem: "ROTULO_FOTO_IA",
              dataConferencia: new Date(),
              confirmadoPorId: usuario.id,
            },
          },
        },
      },
    });

    await tx.ingredienteAlergenico.deleteMany({ where: { ingredienteId } });
    if (confirmacao.alergenicos.length > 0) {
      await tx.ingredienteAlergenico.createMany({
        data: confirmacao.alergenicos.map((a) => ({
          ingredienteId,
          alergenico: a.alergenico,
          status: "CONTEM",
          derivado: a.derivado,
        })),
      });
    }

    await registrarAuditoria(
      {
        usuarioId: usuario.id,
        tabela: "ingrediente_nutrientes",
        registroId: atual.nutrientes?.id ?? ingredienteId,
        acao: "editar",
        campo: "origem",
        valorAntigo: atual.nutrientes?.origem ?? null,
        valorNovo: "ROTULO_FOTO_IA (confirmado por " + usuario.name + ")",
      },
      tx,
    );
  });

  await invalidarReceitasPorIngrediente(
    ingredienteId,
    `Dados nutricionais de "${atual.nome}" confirmados a partir de leitura por IA da foto do rótulo`,
    usuario.id,
  );

  revalidatePath(`/ingredientes/${ingredienteId}`);
  revalidatePath("/ingredientes");
}
