-- CreateEnum
CREATE TYPE "TipoFisicoAlimento" AS ENUM ('SOLIDO', 'LIQUIDO');

-- AlterTable
ALTER TABLE "receita_versoes" ADD COLUMN     "tipoFisico" "TipoFisicoAlimento" NOT NULL DEFAULT 'SOLIDO';
