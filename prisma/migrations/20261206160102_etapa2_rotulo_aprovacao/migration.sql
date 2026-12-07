/*
  Warnings:

  - Added the required column `atualizadoEm` to the `rotulo_textos` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "StatusAprovacaoReceita" AS ENUM ('RASCUNHO', 'EM_REVISAO', 'APROVADO', 'PRECISA_REVISAR');

-- CreateEnum
CREATE TYPE "TipoComercializacao" AS ENUM ('EMBALADO_TERCEIROS', 'FRACIONADO_ESTABELECIMENTO');

-- AlterEnum
ALTER TYPE "Perfil" ADD VALUE 'APROVADOR';

-- AlterTable
ALTER TABLE "ingrediente_alergenicos" ADD COLUMN     "derivado" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ingrediente_nutrientes" ADD COLUMN     "lactoseMgPor100g" DECIMAL(10,3);

-- AlterTable
ALTER TABLE "receita_versoes" ADD COLUMN     "aprovadoEm" TIMESTAMP(3),
ADD COLUMN     "aprovadoPorId" TEXT,
ADD COLUMN     "motivoRevisao" TEXT,
ADD COLUMN     "statusAprovacao" "StatusAprovacaoReceita" NOT NULL DEFAULT 'RASCUNHO',
ADD COLUMN     "tipoComercializacao" "TipoComercializacao" NOT NULL DEFAULT 'EMBALADO_TERCEIROS';

-- AlterTable
ALTER TABLE "rotulo_textos" ADD COLUMN     "atualizadoEm" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "instrucoesConservacao" TEXT,
ADD COLUMN     "instrucoesUsoPreparo" TEXT,
ADD COLUMN     "podeConterTexto" TEXT;

-- CreateTable
CREATE TABLE "dados_empresa" (
    "id" TEXT NOT NULL,
    "razaoSocial" TEXT,
    "cnpj" TEXT,
    "endereco" TEXT,
    "paisOrigem" TEXT DEFAULT 'Brasil',
    "atualizadoPorId" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dados_empresa_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_aprovadoPorId_fkey" FOREIGN KEY ("aprovadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rotulo_textos" ADD CONSTRAINT "rotulo_textos_receitaVersaoId_fkey" FOREIGN KEY ("receitaVersaoId") REFERENCES "receita_versoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
