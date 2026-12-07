-- CreateEnum
CREATE TYPE "OrigemCadastroIngrediente" AS ENUM ('MANUAL', 'IMPORTADO_TACO', 'IMPORTADO_OPEN_FOOD_FACTS');

-- AlterEnum
ALTER TYPE "OrigemDadoNutricional" ADD VALUE 'ROTULO_FOTO_IA';

-- AlterTable
ALTER TABLE "ingrediente_nutrientes" ADD COLUMN     "confirmadoPorId" TEXT;

-- AlterTable
ALTER TABLE "ingredientes" ADD COLUMN     "origemCadastro" "OrigemCadastroIngrediente" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "origemCadastroCodigo" TEXT,
ADD COLUMN     "origemCadastroEm" TIMESTAMP(3),
ADD COLUMN     "origemCadastroFonte" TEXT;

-- CreateTable
CREATE TABLE "leituras_rotulo_ia" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "ingredienteId" TEXT NOT NULL,
    "sucesso" BOOLEAN NOT NULL,
    "mensagemErro" TEXT,
    "modeloUsado" TEXT,
    "tokensEntrada" INTEGER,
    "tokensSaida" INTEGER,
    "custoUsdEstimado" DECIMAL(10,6),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leituras_rotulo_ia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "leituras_rotulo_ia_usuarioId_criadoEm_idx" ON "leituras_rotulo_ia"("usuarioId", "criadoEm");

-- AddForeignKey
ALTER TABLE "ingrediente_nutrientes" ADD CONSTRAINT "ingrediente_nutrientes_confirmadoPorId_fkey" FOREIGN KEY ("confirmadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leituras_rotulo_ia" ADD CONSTRAINT "leituras_rotulo_ia_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leituras_rotulo_ia" ADD CONSTRAINT "leituras_rotulo_ia_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "ingredientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
