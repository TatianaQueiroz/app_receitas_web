// Dados de exemplo para o ambiente de TESTE: um administrador inicial, as
// regras legais (ConfigLegal) e algumas receitas de exemplo.
//
// A "bandeja de frios" usa os números exatos do Caso de Teste 1 do briefing
// (dados nutricionais informados, não inventados). Pudim, mousse e carne
// recheada são criados apenas como ESTRUTURA (ingredientes/receita) — os
// valores nutricionais ficam deliberadamente em branco ("dado ausente") até
// que a Tatiana envie os valores reais; rodar o cálculo nessas receitas deve
// mostrar a tabela como PROVISÓRIA, nunca tratar a lacuna como zero.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { LINHAS_SEED_CONFIG_LEGAL } from "../src/lib/config-legal/seed";

const prisma = new PrismaClient();

/** Insere as linhas do seed que ainda faltam na tabela (nunca sobrescreve
 * uma chave já presente) — mesma lógica de src/lib/config-legal/repositorio.ts,
 * duplicada aqui porque este script roda fora do Next.js (tsx direto). */
async function semearConfigLegal() {
  const existentes = await prisma.configLegal.findMany({ select: { chave: true } });
  const chavesExistentes = new Set(existentes.map((l) => l.chave));
  const faltando = LINHAS_SEED_CONFIG_LEGAL.filter((linha) => !chavesExistentes.has(linha.chave));
  if (faltando.length === 0) {
    console.log("✔ Regras legais já estavam todas carregadas.");
    return;
  }
  await prisma.configLegal.createMany({
    data: faltando.map((linha) => ({
      chave: linha.chave,
      valor: linha.valor,
      unidade: linha.unidade,
      normaReferencia: linha.normaReferencia,
      dataVerificacao: linha.valor !== null ? new Date() : null,
      observacao:
        linha.valor !== null
          ? "Confirmado contra o texto oficial — ver src/lib/config-legal/seed.ts."
          : "Sem valor normativo encontrado/aplicável. Não preencher sem base oficial.",
    })),
  });
  console.log(`✔ ${faltando.length} regra(s) legal(is) nova(s) carregada(s).`);
}

async function semearAdmin() {
  const existente = await prisma.usuario.findFirst({ where: { perfil: "ADMINISTRADOR" } });
  if (existente) return;

  const senhaProvisoria = "TrocarSenha123!";
  const senhaHash = await bcrypt.hash(senhaProvisoria, 10);
  const admin = await prisma.usuario.create({
    data: {
      nome: "Administrador",
      email: "admin@irmaoskehdi.com.br",
      senhaHash,
      perfil: "ADMINISTRADOR",
      podeVerCusto: true,
    },
  });
  console.log(`✔ Usuário administrador criado: ${admin.email} / senha provisória: ${senhaProvisoria}`);
  console.log("  TROQUE ESSA SENHA assim que entrar pela primeira vez.");
  return admin;
}

async function semearBandejaDeFrios(criadoPorId: string) {
  const existente = await prisma.receita.findFirst({ where: { nome: "Bandeja de Frios (exemplo)" } });
  if (existente) {
    // Receita já existia (de uma publicação anterior à etapa 2) — ainda
    // assim garante que os dados de alergênicos/lactose/glúten (novos nesta
    // etapa) fiquem preenchidos nos ingredientes já cadastrados.
    await atualizarAlergenicosBandejaDeFrios();
    return;
  }

  // Etapa 2 (Caso de Teste 1): leite e soja (e derivados), "CONTÉM LACTOSE",
  // "NÃO CONTÉM GLÚTEN". Valores de lactose são estimativas razoáveis para
  // o exemplo (queijo/embutidos com sólidos lácteos) — não são dados reais
  // do fabricante; devem ser substituídos quando o rótulo real chegar.
  const dados = [
    { nome: "Lombo (fatiado)", energiaKcal: 105, proteinaG: 16, gordurasTotaisG: 4.5, gordurasSaturadasG: 2.4, sodioMg: 968, carboidratosG: 0, acucaresTotaisG: 0, lactose: "NAO_CONTEM" as const, alergenicos: [] as { alergenico: string; derivado: boolean }[] },
    { nome: "Salame", energiaKcal: 393, proteinaG: 25, gordurasTotaisG: 31, gordurasSaturadasG: 11, sodioMg: 1772, carboidratosG: 3.5, acucaresTotaisG: 1.4, acucaresAdicionadosG: 0.2, lactose: "NAO_CONTEM" as const, alergenicos: [{ alergenico: "Soja", derivado: true }] },
    { nome: "Mortadela", energiaKcal: 289, proteinaG: 12, gordurasTotaisG: 24, gordurasSaturadasG: 8.5, sodioMg: 1650, carboidratosG: 6.2, acucaresTotaisG: 2, acucaresAdicionadosG: 0.5, lactose: "CONTEM" as const, lactoseMgPor100g: 300, alergenicos: [{ alergenico: "Leites de todas as espécies de animais mamíferos", derivado: true }, { alergenico: "Soja", derivado: true }] },
    { nome: "Muçarela", energiaKcal: 333, proteinaG: 24, gordurasTotaisG: 25, gordurasSaturadasG: 16, sodioMg: 429, carboidratosG: 3, acucaresTotaisG: 3, lactose: "CONTEM" as const, lactoseMgPor100g: 500, alergenicos: [{ alergenico: "Leites de todas as espécies de animais mamíferos", derivado: false }] },
  ];

  const ingredientes = [];
  for (const d of dados) {
    const ing = await prisma.ingrediente.create({
      data: {
        nome: d.nome,
        categoria: "Frios",
        unidadeCompra: "KG",
        precoCompra: 30,
        dataPreco: new Date(),
        fatorCorrecao: 1,
        lactose: d.lactose,
        gluten: "NAO_CONTEM",
        nutrientes: {
          create: {
            energiaKcal: d.energiaKcal,
            proteinaG: d.proteinaG,
            gordurasTotaisG: d.gordurasTotaisG,
            gordurasSaturadasG: d.gordurasSaturadasG,
            sodioMg: d.sodioMg,
            carboidratosG: d.carboidratosG,
            acucaresTotaisG: d.acucaresTotaisG,
            acucaresAdicionadosG: (d as any).acucaresAdicionadosG ?? null,
            lactoseMgPor100g: (d as any).lactoseMgPor100g ?? null,
            // gordurasTransG e fibraG não informados no briefing para estes
            // itens: ficam "dado ausente" de propósito (tornam a tabela
            // PROVISÓRIA, conforme Caso de Teste 4).
            origem: "OUTRA",
            dataConferencia: new Date("2026-12-03"),
          },
        },
        alergenicos: {
          create: d.alergenicos.map((a) => ({ alergenico: a.alergenico, status: "CONTEM", derivado: a.derivado })),
        },
      },
    });
    ingredientes.push(ing);
  }

  const receita = await prisma.receita.create({ data: { nome: "Bandeja de Frios (exemplo)", tipo: "MONTAGEM" } });
  const versao = await prisma.receitaVersao.create({
    data: {
      receitaId: receita.id,
      numeroVersao: 1,
      criadoPorId,
      pesoFinalMedidoG: 200, // 4 x 50g, perda zero (montagem)
      comentarioVersao: "Dados de exemplo do briefing (Caso de Teste 1).",
      ingredientes: {
        create: ingredientes.map((ing) => ({ ingredienteId: ing.id, quantidade: 50, unidade: "g" })),
      },
    },
  });
  await prisma.receita.update({ where: { id: receita.id }, data: { versaoAtualId: versao.id } });
  console.log("✔ Receita de exemplo 'Bandeja de Frios' criada (Caso de Teste 1).");
}

async function atualizarAlergenicosBandejaDeFrios() {
  const dados: Record<string, { lactose: "CONTEM" | "NAO_CONTEM"; lactoseMgPor100g?: number; alergenicos: { alergenico: string; derivado: boolean }[] }> = {
    "Lombo (fatiado)": { lactose: "NAO_CONTEM", alergenicos: [] },
    Salame: { lactose: "NAO_CONTEM", alergenicos: [{ alergenico: "Soja", derivado: true }] },
    Mortadela: {
      lactose: "CONTEM",
      lactoseMgPor100g: 300,
      alergenicos: [
        { alergenico: "Leites de todas as espécies de animais mamíferos", derivado: true },
        { alergenico: "Soja", derivado: true },
      ],
    },
    Muçarela: {
      lactose: "CONTEM",
      lactoseMgPor100g: 500,
      alergenicos: [{ alergenico: "Leites de todas as espécies de animais mamíferos", derivado: false }],
    },
  };

  for (const [nome, d] of Object.entries(dados)) {
    const ing = await prisma.ingrediente.findFirst({ where: { nome } });
    if (!ing) continue;
    await prisma.ingrediente.update({ where: { id: ing.id }, data: { lactose: d.lactose, gluten: "NAO_CONTEM" } });
    if (d.lactoseMgPor100g != null) {
      await prisma.ingredienteNutriente.update({
        where: { ingredienteId: ing.id },
        data: { lactoseMgPor100g: d.lactoseMgPor100g },
      }).catch(() => {});
    }
    await prisma.ingredienteAlergenico.deleteMany({ where: { ingredienteId: ing.id } });
    if (d.alergenicos.length > 0) {
      await prisma.ingredienteAlergenico.createMany({
        data: d.alergenicos.map((a) => ({ ingredienteId: ing.id, alergenico: a.alergenico, status: "CONTEM", derivado: a.derivado })),
      });
    }
  }
  console.log("✔ Alergênicos/lactose/glúten da Bandeja de Frios atualizados (etapa 2).");
}

/** Cria a estrutura (ingredientes + receita) sem inventar nenhum valor
 * nutricional — fica tudo "dado ausente" até os valores reais chegarem. */
async function semearEstruturaSemDados(
  nomeReceita: string,
  tipo: "COCCAO" | "MONTAGEM",
  nomesIngredientes: string[],
  criadoPorId: string,
) {
  const existente = await prisma.receita.findFirst({ where: { nome: nomeReceita } });
  if (existente) return;

  const ingredientes = [];
  for (const nome of nomesIngredientes) {
    let ing = await prisma.ingrediente.findFirst({ where: { nome } });
    if (!ing) {
      ing = await prisma.ingrediente.create({
        data: {
          nome,
          unidadeCompra: "KG",
          precoCompra: 0,
          dataPreco: new Date(),
          fatorCorrecao: 1,
          // nutrientes NÃO criados: ausência total = bloqueia o cálculo com
          // mensagem clara, exatamente como o briefing exige.
        },
      });
    }
    ingredientes.push(ing);
  }

  const receita = await prisma.receita.create({ data: { nome: nomeReceita, tipo } });
  const versao = await prisma.receitaVersao.create({
    data: {
      receitaId: receita.id,
      numeroVersao: 1,
      criadoPorId,
      comentarioVersao:
        "Estrutura de exemplo — preços e valores nutricionais ainda não informados (aguardando dados reais).",
      ingredientes: {
        create: ingredientes.map((ing) => ({ ingredienteId: ing.id, quantidade: 100, unidade: "g" })),
      },
    },
  });
  await prisma.receita.update({ where: { id: receita.id }, data: { versaoAtualId: versao.id } });
  console.log(`✔ Estrutura de exemplo '${nomeReceita}' criada (sem dados nutricionais — ainda pendente).`);
}

async function main() {
  await semearConfigLegal();
  const admin = await semearAdmin();
  const adminId = admin?.id ?? (await prisma.usuario.findFirstOrThrow({ where: { perfil: "ADMINISTRADOR" } })).id;

  await semearBandejaDeFrios(adminId);
  await semearEstruturaSemDados("Pudim de Leite Condensado (exemplo)", "COCCAO", ["Ovos", "Leite condensado", "Leite"], adminId);
  await semearEstruturaSemDados("Mousse de Maracujá (exemplo)", "COCCAO", ["Gelatina incolor", "Leite condensado", "Suco de maracujá"], adminId);
  await semearEstruturaSemDados("Carne Recheada com Legumes (exemplo)", "COCCAO", ["Carne (peça)", "Cenoura", "Vagem", "Cebola"], adminId);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
