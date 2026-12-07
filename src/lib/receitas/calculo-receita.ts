// Monta os dados de uma ReceitaVersao do banco e chama o motor de cálculo
// puro (src/lib/calculo). Esta é a única camada que conhece Prisma + regras
// de negócio de "onde vem cada número" — o motor de cálculo em si continua
// sem dependência de banco.

import { prisma } from "@/lib/prisma";
import { converterParaGramas, DadoAusenteError } from "@/lib/calculo/unidades";
import {
  somarNutrientesReceita,
  normalizarPor100g,
  valorPorPorcao,
  calcularPercentualVD,
  avaliarLupaFrontal,
  type IngredienteNaReceita,
  type TotaisNutrientes,
} from "@/lib/calculo/nutricional";
import { calcularCustoReceita, calcularRendimento, calcularCustoPorUnidade, type IngredienteCusto } from "@/lib/calculo/custo";
import { buscarVdr, buscarLimitesLupa } from "@/lib/config-legal/repositorio";
import type { NutrientesPor100g } from "@/lib/calculo/constantes";

const UNIDADES_PARA_GRAMAS_COMPRA: Record<string, number> = {
  KG: 1000,
  L: 1000, // aproximação; cada ingrediente pode ter densidade própria se precisar
  UNIDADE: 1, // tratado via pesoUnidadeG
  CAIXA: 1, // "caixa" não tem peso fixo universal — ver observação abaixo
};

export interface LacunaDado {
  ingrediente: string;
  descricao: string;
  /** Link direto para a tela onde esse dado é cadastrado, quando existir. */
  link?: string;
}

export interface ResultadoCalculoReceita {
  provisorio: boolean;
  lacunas: LacunaDado[];
  pesoCruTotalG: number;
  pesoFinalG: number | null;
  rendimento: ReturnType<typeof calcularRendimento> | null;
  nutricional: {
    totaisAbsolutos: TotaisNutrientes | null;
    por100g: TotaisNutrientes | null;
    porPorcao: TotaisNutrientes | null;
    percentualVD: Record<string, number | null> | null;
    lupaFrontal: ReturnType<typeof avaliarLupaFrontal> | null;
  };
  custo: ReturnType<typeof calcularCustoReceita> | null;
  custoPorUnidade: ReturnType<typeof calcularCustoPorUnidade> | null;
}

export async function calcularReceitaVersao(receitaVersaoId: string): Promise<ResultadoCalculoReceita> {
  const versao = await prisma.receitaVersao.findUniqueOrThrow({
    where: { id: receitaVersaoId },
    include: {
      ingredientes: { include: { ingrediente: { include: { nutrientes: true } } } },
    },
  });

  const lacunas: LacunaDado[] = [];
  const ingredientesNutricional: IngredienteNaReceita[] = [];
  const ingredientesCusto: IngredienteCusto[] = [];
  let pesoCruTotalG = 0;

  for (const ri of versao.ingredientes) {
    const ing = ri.ingrediente;
    let gramasLiquidas: number;
    try {
      gramasLiquidas = converterParaGramas(Number(ri.quantidade), ri.unidade as any, ing.nome, {
        pesoUnidadeG: ing.pesoUnidadeG ? Number(ing.pesoUnidadeG) : null,
        densidadeGPorMl: ing.densidadeGPorMl ? Number(ing.densidadeGPorMl) : null,
      });
    } catch (erro) {
      if (erro instanceof DadoAusenteError) {
        lacunas.push({ ingrediente: ing.nome, descricao: erro.message, link: `/ingredientes/${ing.id}` });
        continue;
      }
      throw erro;
    }

    pesoCruTotalG += gramasLiquidas;

    const nutr = ing.nutrientes;
    const nutrientesPor100g: NutrientesPor100g = {
      energiaKcal: nutr?.energiaKcal != null ? Number(nutr.energiaKcal) : null,
      carboidratosG: nutr?.carboidratosG != null ? Number(nutr.carboidratosG) : null,
      acucaresTotaisG: nutr?.acucaresTotaisG != null ? Number(nutr.acucaresTotaisG) : null,
      acucaresAdicionadosG: nutr?.acucaresAdicionadosG != null ? Number(nutr.acucaresAdicionadosG) : null,
      proteinaG: nutr?.proteinaG != null ? Number(nutr.proteinaG) : null,
      gordurasTotaisG: nutr?.gordurasTotaisG != null ? Number(nutr.gordurasTotaisG) : null,
      gordurasSaturadasG: nutr?.gordurasSaturadasG != null ? Number(nutr.gordurasSaturadasG) : null,
      gordurasTransG: nutr?.gordurasTransG != null ? Number(nutr.gordurasTransG) : null,
      fibraG: nutr?.fibraG != null ? Number(nutr.fibraG) : null,
      sodioMg: nutr?.sodioMg != null ? Number(nutr.sodioMg) : null,
    };

    ingredientesNutricional.push({
      id: ing.id,
      nome: ing.nome,
      gramasLiquidas,
      retencaoNutrientesPct: Number(ri.retencaoNutrientesPct),
      nutrientesPor100g,
    });

    const gramasPorUnidadeCompra =
      ing.unidadeCompra === "UNIDADE" && ing.pesoUnidadeG
        ? Number(ing.pesoUnidadeG)
        : ing.unidadeCompra === "L" && ing.densidadeGPorMl
          ? 1000 * Number(ing.densidadeGPorMl)
          : UNIDADES_PARA_GRAMAS_COMPRA[ing.unidadeCompra] ?? 1000;

    ingredientesCusto.push({
      nome: ing.nome,
      gramasLiquidas,
      fatorCorrecao: Number(ing.fatorCorrecao),
      precoCompra: Number(ing.precoCompra),
      gramasPorUnidadeCompra,
    });
  }

  const pesoFinalG = versao.pesoFinalMedidoG
    ? Number(versao.pesoFinalMedidoG)
    : versao.perdaProcessoPct != null
      ? pesoCruTotalG * (1 - Number(versao.perdaProcessoPct) / 100)
      : pesoCruTotalG; // montagem sem perda informada: peso final = peso cru

  const rendimento = pesoCruTotalG > 0 ? calcularRendimento(pesoCruTotalG, pesoFinalG) : null;

  const { totais, camposAusentes } = somarNutrientesReceita(ingredientesNutricional);
  for (const campo of camposAusentes) {
    lacunas.push({
      ingrediente: campo.descricao.split(":")[0],
      descricao: campo.descricao,
      link: `/ingredientes/${campo.ingredienteId}`,
    });
  }

  let por100g: TotaisNutrientes | null = null;
  let porPorcao: TotaisNutrientes | null = null;
  let percentualVD: Record<string, number | null> | null = null;
  let lupaFrontal: ReturnType<typeof avaliarLupaFrontal> | null = null;

  if (totais && pesoFinalG > 0) {
    por100g = normalizarPor100g(totais, pesoFinalG);
    if (versao.pesoPorcaoG) {
      porPorcao = valorPorPorcao(por100g, Number(versao.pesoPorcaoG));
      try {
        const vdr = await buscarVdr();
        percentualVD = calcularPercentualVD(porPorcao, vdr);
      } catch (erro: any) {
        lacunas.push({ ingrediente: "(regra legal)", descricao: erro.message, link: "/config-legal" });
      }
    } else {
      lacunas.push({
        ingrediente: "(receita)",
        descricao: "Porção (g) não cadastrada — necessária para %VD.",
        link: `/receitas/${versao.receitaId}/editar`,
      });
    }
    try {
      const limitesLupa = await buscarLimitesLupa();
      lupaFrontal = avaliarLupaFrontal(por100g, limitesLupa);
    } catch (erro: any) {
      lacunas.push({ ingrediente: "(regra legal)", descricao: erro.message, link: "/config-legal" });
    }
  }

  const custo = calcularCustoReceita(
    ingredientesCusto,
    (versao.itensExtras as { descricao: string; valor: number }[] | null) ?? [],
  );
  const custoPorUnidade =
    pesoFinalG > 0
      ? calcularCustoPorUnidade(custo.custoTotalReceita, pesoFinalG, versao.numeroPorcoesOuUnidades)
      : null;

  return {
    provisorio: lacunas.length > 0,
    lacunas,
    pesoCruTotalG,
    pesoFinalG,
    rendimento,
    nutricional: { totaisAbsolutos: totais, por100g, porPorcao, percentualVD, lupaFrontal },
    custo,
    custoPorUnidade,
  };
}
