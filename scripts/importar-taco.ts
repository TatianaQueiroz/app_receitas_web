// Executa a importação de ingredientes da TACO via linha de comando:
//   npx tsx scripts/importar-taco.ts

import { PrismaClient } from "@prisma/client";
import { importarIngredientesTaco } from "../src/lib/importacao-taco/importar";

const prisma = new PrismaClient();

async function main() {
  const resultado = await importarIngredientesTaco(prisma);
  console.log(`✔ ${resultado.criados.length} ingrediente(s) novo(s) importado(s) da TACO:`);
  for (const nome of resultado.criados) console.log(`  - ${nome}`);
  if (resultado.jaExistentes.length > 0) {
    console.log(`\n(${resultado.jaExistentes.length} já existiam e foram ignorados.)`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
