// Monta todos os dados do rótulo de uma versão de receita: lupa frontal
// (sólido/líquido), alergênicos automáticos, lactose, glúten, lista de
// ingredientes e Painel de Conformidade. Única camada que conhece Prisma
// para o rótulo — o motor de cálculo em si (src/lib/rotulo/*.ts, exceto
// este arquivo) continua sem dependência de banco.

import { prisma } from "@/lib/prisma";
import { calcularReceitaVersao } from "@/lib/receitas/calculo-receita";
import { buscarLimitesLupa, buscarLactoseLimiteMgPor100, buscarTemplatesTextoRotulo } from "@/lib/config-legal/repositorio";
import { montarDeclaracaoAlergenicos, formatarPodeConter, type AlergenicoIngrediente } from "./alergenicos";
import { avaliarContemLactose, LactoseAusenteError, type IngredienteLactose } from "./lactose";
import { avaliarContemGluten, textoGluten } from "./gluten";
import { montarListaIngredientes, type IngredienteParaLista } from "./lista-ingredientes";
import { avaliarConformidade, type EntradaConformidade, type ResultadoConformidade } from "./conformidade";
import { avaliarLupaFrontal } from "@/lib/calculo/nutricional";

export interface DadosRotulo {
  receitaNome: string;
  tipoComercializacao: "EMBALADO_TERCEIROS" | "FRACIONADO_ESTABELECIMENTO";
  tipoFisico: "SOLIDO" | "LIQUIDO";
  statusAprovacao: string;
  pesoFinalG: number | null;
  listaIngredientesTexto: string | null;
  alergenicosTexto: string | null;
  podeConterTexto: string | null;
  contemLactose: boolean | null;
  lactoseErro: string | null;
  lactoseMgPor100gProdutoFinal: number | null;
  contemGluten: boolean;
  gluteTexto: string;
  lupaFrontal: ReturnType<typeof avaliarLupaFrontal> | null;
  conformidade: ResultadoConformidade;
  dadosEmpresa: {
    razaoSocial: string | null;
    cnpj: string | null;
    endereco: string | null;
    paisOrigem: string | null;
  } | null;
  rotuloTexto: {
    denominacaoVenda: string | null;
    conteudoLiquido: string | null;
    fabricanteInfo: string | null;
    instrucoesConservacao: string | null;
    instrucoesUsoPreparo: string | null;
    podeConterTexto: string | null;
    lote: string | null;
    validade: string | null;
  } | null;
}

export async function montarDadosRotulo(receitaVersaoId: string): Promise<DadosRotulo> {
  const versao = await prisma.receitaVersao.findUniqueOrThrow({
    where: { id: receitaVersaoId },
    include: {
      receita: true,
      rotulo: true,
      ingredientes: {
        include: {
          ingrediente: { include: { nutrientes: true, alergenicos: true } },
        },
      },
    },
  });

  const dadosEmpresa = await prisma.dadosEmpresa.findFirst();
  const templates = await buscarTemplatesTextoRotulo();

  // --- Lista de ingredientes (ordem decrescente de peso) ---
  const resultadoCalculo = await calcularReceitaVersao(receitaVersaoId);
  const pesoFinalG = resultadoCalculo.pesoFinalG;

  const ingredientesParaLista: IngredienteParaLista[] = [];
  for (const ri of versao.ingredientes) {
    const { converterParaGramas } = await import("@/lib/calculo/unidades");
    let gramasLiquidas = 0;
    try {
      gramasLiquidas = converterParaGramas(Number(ri.quantidade), ri.unidade as any, ri.ingrediente.nome, {
        pesoUnidadeG: ri.ingrediente.pesoUnidadeG ? Number(ri.ingrediente.pesoUnidadeG) : null,
        densidadeGPorMl: ri.ingrediente.densidadeGPorMl ? Number(ri.ingrediente.densidadeGPorMl) : null,
      });
    } catch {
      continue;
    }
    ingredientesParaLista.push({ nome: ri.ingrediente.nome, gramasLiquidas });
  }
  const listaIngredientesTexto =
    pesoFinalG != null && ingredientesParaLista.length > 0
      ? montarListaIngredientes(ingredientesParaLista, pesoFinalG)
      : null;

  // --- Alergênicos automáticos ---
  const alergenicosIngredientes: AlergenicoIngrediente[] = versao.ingredientes.flatMap((ri) =>
    ri.ingrediente.alergenicos.map((a) => ({
      alergenico: a.alergenico,
      status: a.status as AlergenicoIngrediente["status"],
      derivado: a.derivado,
    })),
  );
  let alergenicosTexto: string | null = null;
  if (
    templates.alergenicosContem &&
    templates.alergenicosDerivados &&
    templates.alergenicosContemEDerivados
  ) {
    const resultado = montarDeclaracaoAlergenicos(alergenicosIngredientes, {
      contem: templates.alergenicosContem,
      derivados: templates.alergenicosDerivados,
      contemEDerivados: templates.alergenicosContemEDerivados,
      podeConter: templates.alergenicosPodeConter ?? "",
    });
    alergenicosTexto = resultado.textoAutomatico;
  }

  const podeConterLivre = versao.rotulo?.podeConterTexto ?? null;
  const podeConterTexto =
    podeConterLivre && templates.alergenicosPodeConter
      ? formatarPodeConter(podeConterLivre, templates.alergenicosPodeConter)
      : null;

  // --- Lactose ---
  let contemLactose: boolean | null = null;
  let lactoseErro: string | null = null;
  let lactoseMgPor100gProdutoFinal: number | null = null;
  if (pesoFinalG != null && pesoFinalG > 0) {
    try {
      const limite = await buscarLactoseLimiteMgPor100();
      if (limite == null) {
        lactoseErro = 'Falta cadastrar o limite de lactose ("CONTÉM LACTOSE") em Configurações legais.';
      } else {
        const ingredientesLactose: IngredienteLactose[] = [];
        for (const ri of versao.ingredientes) {
          const { converterParaGramas } = await import("@/lib/calculo/unidades");
          let gramasLiquidas: number;
          try {
            gramasLiquidas = converterParaGramas(Number(ri.quantidade), ri.unidade as any, ri.ingrediente.nome, {
              pesoUnidadeG: ri.ingrediente.pesoUnidadeG ? Number(ri.ingrediente.pesoUnidadeG) : null,
              densidadeGPorMl: ri.ingrediente.densidadeGPorMl ? Number(ri.ingrediente.densidadeGPorMl) : null,
            });
          } catch {
            continue;
          }
          const lactoseStatus = ri.ingrediente.lactose;
          const lactoseMg =
            lactoseStatus === "NAO_CONTEM"
              ? 0
              : ri.ingrediente.nutrientes?.lactoseMgPor100g != null
                ? Number(ri.ingrediente.nutrientes.lactoseMgPor100g)
                : null;
          ingredientesLactose.push({ nome: ri.ingrediente.nome, gramasLiquidas, lactoseMgPor100g: lactoseMg });
        }
        const resultado = avaliarContemLactose(ingredientesLactose, pesoFinalG, limite);
        contemLactose = resultado.contemLactose;
        lactoseMgPor100gProdutoFinal = resultado.lactoseMgPor100gProdutoFinal;
      }
    } catch (erro) {
      if (erro instanceof LactoseAusenteError) lactoseErro = erro.message;
      else throw erro;
    }
  }

  // --- Glúten ---
  const contemGluten = avaliarContemGluten(versao.ingredientes.map((ri) => ri.ingrediente.gluten as any));
  const gluteTexto = textoGluten(
    contemGluten,
    templates.gluteContem ?? "CONTÉM GLÚTEN",
    templates.gluteNaoContem ?? "NÃO CONTÉM GLÚTEN",
  );

  // --- Lupa frontal (sólido/líquido) ---
  let lupaFrontal: ReturnType<typeof avaliarLupaFrontal> | null = null;
  if (resultadoCalculo.nutricional.por100g) {
    try {
      const limites = await buscarLimitesLupa(versao.tipoFisico as "SOLIDO" | "LIQUIDO");
      lupaFrontal = avaliarLupaFrontal(resultadoCalculo.nutricional.por100g, limites);
    } catch {
      lupaFrontal = null;
    }
  }

  // --- Painel de Conformidade ---
  const entrada: EntradaConformidade = {
    denominacaoVenda: !!versao.rotulo?.denominacaoVenda,
    listaIngredientes: !!listaIngredientesTexto,
    alergenicosOk: lactoseErro == null && alergenicosIngredientes.every((a) => a.status !== undefined),
    lactoseOk: contemLactose != null,
    tabelaNutricionalOk: resultadoCalculo.nutricional.por100g != null,
    conteudoLiquido: !!versao.rotulo?.conteudoLiquido,
    fabricanteInfo: !!(dadosEmpresa?.razaoSocial && dadosEmpresa?.endereco),
    lote: true, // lote/validade variam por lote físico — não bloqueiam o modelo de rótulo da receita
    validade: true,
    glutenOk: true,
  };
  const conformidade = avaliarConformidade(versao.tipoComercializacao as any, entrada);

  return {
    receitaNome: versao.receita.nome,
    tipoComercializacao: versao.tipoComercializacao as any,
    tipoFisico: versao.tipoFisico as any,
    statusAprovacao: versao.statusAprovacao,
    pesoFinalG,
    listaIngredientesTexto,
    alergenicosTexto,
    podeConterTexto,
    contemLactose,
    lactoseErro,
    lactoseMgPor100gProdutoFinal,
    contemGluten,
    gluteTexto,
    lupaFrontal,
    conformidade,
    dadosEmpresa: dadosEmpresa
      ? {
          razaoSocial: dadosEmpresa.razaoSocial,
          cnpj: dadosEmpresa.cnpj,
          endereco: dadosEmpresa.endereco,
          paisOrigem: dadosEmpresa.paisOrigem,
        }
      : null,
    rotuloTexto: versao.rotulo
      ? {
          denominacaoVenda: versao.rotulo.denominacaoVenda,
          conteudoLiquido: versao.rotulo.conteudoLiquido,
          fabricanteInfo: versao.rotulo.fabricanteInfo,
          instrucoesConservacao: versao.rotulo.instrucoesConservacao,
          instrucoesUsoPreparo: versao.rotulo.instrucoesUsoPreparo,
          podeConterTexto: versao.rotulo.podeConterTexto,
          lote: versao.rotulo.lote,
          validade: versao.rotulo.validade,
        }
      : null,
  };
}
