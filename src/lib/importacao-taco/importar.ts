// Importação de ingredientes genéricos da TACO — Etapa 3.
//
// Idempotente: roda quantas vezes precisar sem duplicar (identifica pelo
// código TACO já importado antes). Nunca sobrescreve um ingrediente editado
// manualmente depois da importação — só cria o que ainda não existe.

import type { PrismaClient } from "@prisma/client";
import { ITENS_TACO, FONTE_TACO, type ItemTaco } from "./dados-taco";

export interface ResultadoImportacaoTaco {
  criados: string[];
  jaExistentes: string[];
}

export async function importarIngredientesTaco(prisma: PrismaClient): Promise<ResultadoImportacaoTaco> {
  const criados: string[] = [];
  const jaExistentes: string[] = [];

  for (const item of ITENS_TACO) {
    const existente = await prisma.ingrediente.findFirst({
      where: { origemCadastro: "IMPORTADO_TACO", origemCadastroCodigo: item.codigoTaco },
    });
    if (existente) {
      jaExistentes.push(item.nome);
      continue;
    }

    await criarIngredienteTaco(prisma, item);
    criados.push(item.nome);
  }

  return { criados, jaExistentes };
}

async function criarIngredienteTaco(prisma: PrismaClient, item: ItemTaco) {
  await prisma.ingrediente.create({
    data: {
      nome: item.nome,
      categoria: item.categoria,
      unidadeCompra: "KG",
      precoCompra: 0, // preço não vem da TACO — fica 0 até o preço real de compra ser informado
      dataPreco: new Date(),
      fatorCorrecao: 1,
      origemCadastro: "IMPORTADO_TACO",
      origemCadastroFonte: FONTE_TACO,
      origemCadastroCodigo: item.codigoTaco,
      origemCadastroEm: new Date(),
      nutrientes: {
        create: {
          energiaKcal: item.energiaKcal,
          carboidratosG: item.carboidratosG,
          // Etapa 3, Caso de Teste 3: a TACO não publica açúcares
          // adicionados para nenhum alimento in natura — fica "dado
          // ausente" de propósito, não um esquecimento da importação.
          acucaresTotaisG: null,
          acucaresAdicionadosG: null,
          proteinaG: item.proteinaG,
          gordurasTotaisG: item.gordurasTotaisG,
          // A TACO também não publica gorduras saturadas/trans para a
          // maioria dos alimentos in natura.
          gordurasSaturadasG: null,
          gordurasTransG: null,
          fibraG: item.fibraG,
          sodioMg: item.sodioMg,
          origem: "TACO",
          dataConferencia: new Date(),
        },
      },
    },
  });
}
