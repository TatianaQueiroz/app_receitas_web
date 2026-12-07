import { prisma } from "@/lib/prisma";
import { LINHAS_SEED_CONFIG_LEGAL } from "./seed";
import type { NutrienteChave } from "@/lib/calculo/constantes";
import type { Vdr, LimitesLupa } from "@/lib/calculo/nutricional";

/** Insere as linhas do seed que ainda não existem na tabela (nunca
 * sobrescreve uma chave já presente/editada por um Administrador) — permite
 * adicionar novas chaves (ex.: etapa 2) sem afetar o que já foi conferido. */
export async function semearConfigLegal() {
  const existentes = await prisma.configLegal.findMany({ select: { chave: true } });
  const chavesExistentes = new Set(existentes.map((l) => l.chave));
  const faltando = LINHAS_SEED_CONFIG_LEGAL.filter((linha) => !chavesExistentes.has(linha.chave));
  if (faltando.length === 0) return;
  await prisma.configLegal.createMany({
    data: faltando.map((linha) => ({
      chave: linha.chave,
      valor: linha.valor,
      unidade: linha.unidade,
      normaReferencia: linha.normaReferencia,
      dataVerificacao: linha.valor !== null ? new Date() : null,
      observacao:
        linha.valor !== null
          ? "Confirmado contra o texto oficial — ver src/lib/config-legal/seed.ts para as fontes e a data."
          : "Sem valor normativo encontrado/aplicável — ver src/lib/config-legal/seed.ts. Não preencher sem base oficial.",
    })),
  });
}

async function buscarMapa(prefixo: string): Promise<Record<string, number | null>> {
  const linhas = await prisma.configLegal.findMany({ where: { chave: { startsWith: prefixo } } });
  const mapa: Record<string, number | null> = {};
  for (const linha of linhas) {
    const chaveNutriente = linha.chave.slice(prefixo.length);
    mapa[chaveNutriente] = linha.valor !== null ? Number(linha.valor) : null;
  }
  return mapa;
}

export async function buscarVdr(): Promise<Vdr> {
  return (await buscarMapa("vdr_")) as Vdr;
}

export async function buscarNaoSignificativos(): Promise<Partial<Record<NutrienteChave, number | null>>> {
  return (await buscarMapa("naoSignificativo_")) as Partial<Record<NutrienteChave, number | null>>;
}

/** `tipoFisico` escolhe entre os limites de sólido (por 100 g) ou de
 * líquido (por 100 mL) — Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020
 * trazem os dois conjuntos. Ver src/lib/config-legal/seed.ts. */
export async function buscarLimitesLupa(tipoFisico: "SOLIDO" | "LIQUIDO" = "SOLIDO"): Promise<LimitesLupa> {
  const sufixo = tipoFisico === "LIQUIDO" ? "100ml" : "100g";
  const acucares = await prisma.configLegal.findUnique({
    where: { chave: `lupaAcucarAdicionadoLimite${sufixo}` },
  });
  const saturadas = await prisma.configLegal.findUnique({
    where: { chave: `lupaGorduraSaturadaLimite${sufixo}` },
  });
  const sodio = await prisma.configLegal.findUnique({ where: { chave: `lupaSodioLimite${sufixo}` } });
  return {
    acucaresAdicionadosG: acucares?.valor != null ? Number(acucares.valor) : null,
    gordurasSaturadasG: saturadas?.valor != null ? Number(saturadas.valor) : null,
    sodioMg: sodio?.valor != null ? Number(sodio.valor) : null,
  };
}

export async function buscarLactoseLimiteMgPor100(): Promise<number | null> {
  const linha = await prisma.configLegal.findUnique({ where: { chave: "lactoseLimiteMgPor100" } });
  return linha?.valor != null ? Number(linha.valor) : null;
}

export interface TemplatesTextoRotulo {
  alergenicosContem: string | null;
  alergenicosDerivados: string | null;
  alergenicosContemEDerivados: string | null;
  alergenicosPodeConter: string | null;
  gluteContem: string | null;
  gluteNaoContem: string | null;
}

export async function buscarTemplatesTextoRotulo(): Promise<TemplatesTextoRotulo> {
  const chaves = [
    "alergenicosTextoContem",
    "alergenicosTextoDerivados",
    "alergenicosTextoContemEDerivados",
    "alergenicosTextoPodeConter",
    "gluteTextoContem",
    "gluteTextoNaoContem",
  ];
  const linhas = await prisma.configLegal.findMany({ where: { chave: { in: chaves } } });
  const mapa = new Map(linhas.map((l) => [l.chave, l.valor]));
  return {
    alergenicosContem: mapa.get("alergenicosTextoContem") ?? null,
    alergenicosDerivados: mapa.get("alergenicosTextoDerivados") ?? null,
    alergenicosContemEDerivados: mapa.get("alergenicosTextoContemEDerivados") ?? null,
    alergenicosPodeConter: mapa.get("alergenicosTextoPodeConter") ?? null,
    gluteContem: mapa.get("gluteTextoContem") ?? null,
    gluteNaoContem: mapa.get("gluteTextoNaoContem") ?? null,
  };
}

/** Atualiza um valor de ConfigLegal e grava o log de auditoria — só
 * Administrador pode chamar isto (verificado na camada de autorização da
 * rota/action, não aqui). */
export async function atualizarConfigLegal(chave: string, novoValor: string | null, usuarioId: string) {
  const atual = await prisma.configLegal.findUnique({ where: { chave } });
  if (!atual) throw new Error(`Chave de configuração legal desconhecida: ${chave}`);

  await prisma.$transaction([
    prisma.configLegal.update({
      where: { chave },
      data: { valor: novoValor, dataVerificacao: new Date(), atualizadoPorId: usuarioId },
    }),
    prisma.logAuditoria.create({
      data: {
        usuarioId,
        tabela: "config_legal",
        registroId: atual.id,
        acao: "editar",
        campo: "valor",
        valorAntigo: atual.valor,
        valorNovo: novoValor,
      },
    }),
  ]);
}
