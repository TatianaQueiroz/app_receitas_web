// Cálculo da tabela de informação nutricional PROVISÓRIA de uma receita
// (qualquer receita: cocção ou montagem — generaliza o que estava em
// app_custo_bandejas/core/nutricional.py só para bandejas).
//
// REGRA DE OURO: nenhum valor normativo (VDR, arredondamento, quantidade não
// significativa, porção, limites da lupa) é inventado aqui. Todos vêm da
// ConfigLegal (banco), que só é preenchida com valores confirmados contra o
// texto oficial (ver src/lib/config-legal/seed.ts). Enquanto um valor não
// estiver preenchido, as funções abaixo lançam ConfigLegalAusenteError em vez
// de calcular algo errado.

import { NUTRIENTES, NOMES_NUTRIENTE, type NutrienteChave, type NutrientesPor100g } from "./constantes";

export class ConfigLegalAusenteError extends Error {
  campo: string;
  normaEsperada: string;
  constructor(campo: string, normaEsperada: string) {
    super(
      `Falta configurar "${campo}" (deve vir de: ${normaEsperada}). Cadastre esse valor em Configurações legais antes de calcular.`,
    );
    this.campo = campo;
    this.normaEsperada = normaEsperada;
    this.name = "ConfigLegalAusenteError";
  }
}

export interface IngredienteNaReceita {
  id: string;
  nome: string;
  gramasLiquidas: number; // já convertido para gramas, parte comestível (pós fator de correção)
  retencaoNutrientesPct: number; // 0-100, padrão 100
  nutrientesPor100g: NutrientesPor100g;
}

export type TotaisNutrientes = Record<NutrienteChave, number>;

export interface CampoNutrienteAusente {
  ingredienteId: string;
  descricao: string;
}

/** Lista os nutrientes ausentes (null) de um ingrediente, com nome legível. */
export function nutrientesAusentes(ing: IngredienteNaReceita): CampoNutrienteAusente[] {
  return NUTRIENTES.filter((n) => ing.nutrientesPor100g[n] == null).map((n) => ({
    ingredienteId: ing.id,
    descricao: `${ing.nome}: ${NOMES_NUTRIENTE[n]}`,
  }));
}

export interface ResultadoSomaNutrientes {
  totais: TotaisNutrientes | null;
  /** Quando há lacunas, totais vem null e esta lista descreve o que falta — a
   * tabela deve ser exibida como PROVISÓRIA com a lacuna em destaque, nunca
   * tratar como zero em silêncio. */
  camposAusentes: CampoNutrienteAusente[];
}

/** Soma os nutrientes de todos os ingredientes da receita (peso real, não por 100g ainda). */
export function somarNutrientesReceita(ingredientes: IngredienteNaReceita[]): ResultadoSomaNutrientes {
  const faltando: CampoNutrienteAusente[] = [];
  for (const ing of ingredientes) {
    faltando.push(...nutrientesAusentes(ing));
  }
  if (faltando.length > 0) {
    return { totais: null, camposAusentes: faltando };
  }

  const totais = Object.fromEntries(NUTRIENTES.map((n) => [n, 0])) as TotaisNutrientes;
  for (const ing of ingredientes) {
    const retencao = ing.retencaoNutrientesPct / 100;
    for (const n of NUTRIENTES) {
      const valor100g = ing.nutrientesPor100g[n]!;
      totais[n] += (valor100g * ing.gramasLiquidas * retencao) / 100;
    }
  }
  return { totais, camposAusentes: [] };
}

export function pesoTotalReceita(ingredientes: IngredienteNaReceita[]): number {
  return ingredientes.reduce((acc, i) => acc + i.gramasLiquidas, 0);
}

/** Converte os totais da receita para valores por 100 g do produto final.
 * Usa o PESO FINAL (depois de perda de processo) — se o produto perde água
 * no preparo, os nutrientes concentram e isso se reflete aqui. */
export function normalizarPor100g(totais: TotaisNutrientes, pesoFinalG: number): TotaisNutrientes {
  if (pesoFinalG <= 0) throw new Error("pesoFinalG deve ser maior que zero");
  return Object.fromEntries(
    NUTRIENTES.map((n) => [n, (totais[n] / pesoFinalG) * 100]),
  ) as TotaisNutrientes;
}

export function valorPorPorcao(valores100g: TotaisNutrientes, porcaoG: number): TotaisNutrientes {
  return Object.fromEntries(
    NUTRIENTES.map((n) => [n, (valores100g[n] * porcaoG) / 100]),
  ) as TotaisNutrientes;
}

export type Vdr = Partial<Record<NutrienteChave, number | null>>;

/** %VD = valor por porção ÷ VDR do nutriente (Anexo II da IN 75/2020).
 * Nutrientes sem VDR definida (açúcares totais, gorduras trans) voltam como
 * `null` (não é erro — é a regra). Nutrientes com VDR obrigatória ausente
 * (não configurada) bloqueiam com ConfigLegalAusenteError. */
export function calcularPercentualVD(
  valoresPorPorcao: TotaisNutrientes,
  vdr: Vdr,
): Partial<Record<NutrienteChave, number | null>> {
  const resultado: Partial<Record<NutrienteChave, number | null>> = {};
  for (const n of NUTRIENTES) {
    const valor = valoresPorPorcao[n];
    const valorVdr = vdr[n];
    if (valorVdr === undefined) {
      // nutriente sem VDR por definição regulatória (ex.: açúcares totais)
      resultado[n] = null;
      continue;
    }
    if (valorVdr === null) {
      throw new ConfigLegalAusenteError(`VDR de ${NOMES_NUTRIENTE[n]}`, "Anexo II da IN Anvisa nº 75/2020");
    }
    resultado[n] = (valor / valorVdr) * 100;
  }
  return resultado;
}

/** Arredondamento por faixa de magnitude (confirmado em app_custo_bandejas,
 * ver src/lib/config-legal/seed.ts para a fonte) + quantidade não
 * significativa (bloqueia se faltar cadastrar). */
export function arredondarValor(
  nutriente: NutrienteChave,
  valor: number,
  naoSignificativos: Partial<Record<NutrienteChave, number | null>>,
): number {
  const limite = naoSignificativos[nutriente];
  if (limite === undefined || limite === null) {
    throw new ConfigLegalAusenteError(
      `quantidade não significativa de ${NOMES_NUTRIENTE[nutriente]}`,
      "Anexo IV da IN Anvisa nº 75/2020",
    );
  }
  if (Math.abs(valor) < limite) return 0;
  if (Math.abs(valor) >= 10) return Math.round(valor);
  if (Math.abs(valor) >= 1) return Math.round(valor * 10) / 10;
  return Math.round(valor * 100) / 100;
}

export interface LimitesLupa {
  acucaresAdicionadosG: number | null;
  gordurasSaturadasG: number | null;
  sodioMg: number | null;
}

export interface ResultadoLupa {
  altoEm: boolean;
  rotulo: string;
  limite100g: number;
  valor100g: number;
}

/** Rotulagem frontal "ALTO EM" (açúcar adicionado, gordura saturada, sódio),
 * conforme Anexo XV da IN 75/2020 + Art. 18 da RDC 429/2020 (alimento sólido). */
export function avaliarLupaFrontal(
  valores100g: TotaisNutrientes,
  limites: LimitesLupa,
): Record<"acucaresAdicionadosG" | "gordurasSaturadasG" | "sodioMg", ResultadoLupa> {
  const chaves: Array<{ chave: "acucaresAdicionadosG" | "gordurasSaturadasG" | "sodioMg"; rotulo: string }> = [
    { chave: "acucaresAdicionadosG", rotulo: "açúcar adicionado" },
    { chave: "gordurasSaturadasG", rotulo: "gordura saturada" },
    { chave: "sodioMg", rotulo: "sódio" },
  ];
  const resultado = {} as Record<"acucaresAdicionadosG" | "gordurasSaturadasG" | "sodioMg", ResultadoLupa>;
  for (const { chave, rotulo } of chaves) {
    const limite = limites[chave];
    if (limite == null) {
      throw new ConfigLegalAusenteError(
        `limite da lupa frontal para ${rotulo}`,
        "Anexo XV da IN Anvisa nº 75/2020 + Art. 18 da RDC Anvisa nº 429/2020",
      );
    }
    const valor = valores100g[chave];
    resultado[chave] = {
      altoEm: valor >= limite,
      rotulo: `ALTO EM ${rotulo.toUpperCase()}`,
      limite100g: limite,
      valor100g: valor,
    };
  }
  return resultado;
}

/** Porção combinada para "para consumo conjunto" de alimentos de naturezas
 * diferentes (resposta 106 do manual de P&R da Anvisa sobre rotulagem
 * nutricional): porção única = soma das porções de cada natureza presente. */
export function porcaoCombinada(porcoesPorNatureza: number[]): number {
  return porcoesPorNatureza.reduce((a, b) => a + b, 0);
}
