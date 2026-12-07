-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ADMINISTRADOR', 'EDITOR', 'CONSULTA');

-- CreateEnum
CREATE TYPE "UnidadeCompra" AS ENUM ('KG', 'L', 'UNIDADE', 'CAIXA');

-- CreateEnum
CREATE TYPE "OrigemDadoNutricional" AS ENUM ('ROTULO_FABRICANTE', 'TACO', 'TBCA', 'USDA', 'MANUAL', 'OUTRA');

-- CreateEnum
CREATE TYPE "StatusAlergenico" AS ENUM ('CONTEM', 'NAO_CONTEM', 'RISCO_CONTAMINACAO_CRUZADA');

-- CreateEnum
CREATE TYPE "TipoReceita" AS ENUM ('COCCAO', 'MONTAGEM');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL DEFAULT 'CONSULTA',
    "podeVerCusto" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredientes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT,
    "unidadeCompra" "UnidadeCompra" NOT NULL,
    "precoCompra" DECIMAL(12,4) NOT NULL,
    "dataPreco" TIMESTAMP(3) NOT NULL,
    "fornecedor" TEXT,
    "codigoBarras" TEXT,
    "pesoUnidadeG" DECIMAL(12,3),
    "densidadeGPorMl" DECIMAL(12,4),
    "fatorCorrecao" DECIMAL(8,4) NOT NULL DEFAULT 1,
    "perdaLimpezaPct" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "lactose" "StatusAlergenico" NOT NULL DEFAULT 'NAO_CONTEM',
    "gluten" "StatusAlergenico" NOT NULL DEFAULT 'NAO_CONTEM',
    "fotoIngredienteUrl" TEXT,
    "fotoRotuloUrl" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ingredientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingrediente_nutrientes" (
    "id" TEXT NOT NULL,
    "ingredienteId" TEXT NOT NULL,
    "energiaKcal" DECIMAL(10,3),
    "carboidratosG" DECIMAL(10,3),
    "acucaresTotaisG" DECIMAL(10,3),
    "acucaresAdicionadosG" DECIMAL(10,3),
    "proteinaG" DECIMAL(10,3),
    "gordurasTotaisG" DECIMAL(10,3),
    "gordurasSaturadasG" DECIMAL(10,3),
    "gordurasTransG" DECIMAL(10,3),
    "fibraG" DECIMAL(10,3),
    "sodioMg" DECIMAL(10,3),
    "origem" "OrigemDadoNutricional" NOT NULL DEFAULT 'MANUAL',
    "dataConferencia" TIMESTAMP(3),

    CONSTRAINT "ingrediente_nutrientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingrediente_alergenicos" (
    "id" TEXT NOT NULL,
    "ingredienteId" TEXT NOT NULL,
    "alergenico" TEXT NOT NULL,
    "status" "StatusAlergenico" NOT NULL DEFAULT 'CONTEM',

    CONSTRAINT "ingrediente_alergenicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingrediente_subingredientes" (
    "id" TEXT NOT NULL,
    "compostoId" TEXT NOT NULL,
    "componenteId" TEXT NOT NULL,

    CONSTRAINT "ingrediente_subingredientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_precos" (
    "id" TEXT NOT NULL,
    "ingredienteId" TEXT NOT NULL,
    "precoCompra" DECIMAL(12,4) NOT NULL,
    "dataPreco" TIMESTAMP(3) NOT NULL,
    "registradoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_precos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receitas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoReceita" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "versaoAtualId" TEXT,

    CONSTRAINT "receitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receita_versoes" (
    "id" TEXT NOT NULL,
    "receitaId" TEXT NOT NULL,
    "numeroVersao" INTEGER NOT NULL,
    "baseadoEmVersaoId" TEXT,
    "pesoFinalMedidoG" DECIMAL(12,3),
    "perdaProcessoPct" DECIMAL(6,4),
    "numeroPorcoesOuUnidades" INTEGER,
    "pesoPorcaoG" DECIMAL(10,3),
    "itensExtras" JSONB,
    "margemLucroPct" DECIMAL(6,4),
    "impostosPct" DECIMAL(6,4),
    "criadoPorId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "comentarioVersao" TEXT,

    CONSTRAINT "receita_versoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receita_ingredientes" (
    "id" TEXT NOT NULL,
    "receitaVersaoId" TEXT NOT NULL,
    "ingredienteId" TEXT NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "unidade" TEXT NOT NULL,
    "retencaoNutrientesPct" DECIMAL(6,3) NOT NULL DEFAULT 100,

    CONSTRAINT "receita_ingredientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "config_legal" (
    "id" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "valor" TEXT,
    "unidade" TEXT,
    "normaReferencia" TEXT NOT NULL,
    "dataVerificacao" TIMESTAMP(3),
    "observacao" TEXT,
    "atualizadoPorId" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "config_legal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "tabela" TEXT NOT NULL,
    "registroId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "campo" TEXT,
    "valorAntigo" TEXT,
    "valorNovo" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rotulo_textos" (
    "id" TEXT NOT NULL,
    "receitaVersaoId" TEXT NOT NULL,
    "denominacaoVenda" TEXT,
    "listaIngredientes" TEXT,
    "conteudoLiquido" TEXT,
    "fabricanteInfo" TEXT,
    "lote" TEXT,
    "validade" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rotulo_textos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ingrediente_nutrientes_ingredienteId_key" ON "ingrediente_nutrientes"("ingredienteId");

-- CreateIndex
CREATE UNIQUE INDEX "ingrediente_alergenicos_ingredienteId_alergenico_key" ON "ingrediente_alergenicos"("ingredienteId", "alergenico");

-- CreateIndex
CREATE UNIQUE INDEX "ingrediente_subingredientes_compostoId_componenteId_key" ON "ingrediente_subingredientes"("compostoId", "componenteId");

-- CreateIndex
CREATE UNIQUE INDEX "receitas_versaoAtualId_key" ON "receitas"("versaoAtualId");

-- CreateIndex
CREATE UNIQUE INDEX "receita_versoes_receitaId_numeroVersao_key" ON "receita_versoes"("receitaId", "numeroVersao");

-- CreateIndex
CREATE UNIQUE INDEX "config_legal_chave_key" ON "config_legal"("chave");

-- CreateIndex
CREATE INDEX "log_auditoria_tabela_registroId_idx" ON "log_auditoria"("tabela", "registroId");

-- CreateIndex
CREATE UNIQUE INDEX "rotulo_textos_receitaVersaoId_key" ON "rotulo_textos"("receitaVersaoId");

-- AddForeignKey
ALTER TABLE "ingrediente_nutrientes" ADD CONSTRAINT "ingrediente_nutrientes_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "ingredientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingrediente_alergenicos" ADD CONSTRAINT "ingrediente_alergenicos_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "ingredientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingrediente_subingredientes" ADD CONSTRAINT "ingrediente_subingredientes_compostoId_fkey" FOREIGN KEY ("compostoId") REFERENCES "ingredientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingrediente_subingredientes" ADD CONSTRAINT "ingrediente_subingredientes_componenteId_fkey" FOREIGN KEY ("componenteId") REFERENCES "ingredientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_precos" ADD CONSTRAINT "historico_precos_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "ingredientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receitas" ADD CONSTRAINT "receitas_versaoAtualId_fkey" FOREIGN KEY ("versaoAtualId") REFERENCES "receita_versoes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_receitaId_fkey" FOREIGN KEY ("receitaId") REFERENCES "receitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_versoes" ADD CONSTRAINT "receita_versoes_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_ingredientes" ADD CONSTRAINT "receita_ingredientes_receitaVersaoId_fkey" FOREIGN KEY ("receitaVersaoId") REFERENCES "receita_versoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receita_ingredientes" ADD CONSTRAINT "receita_ingredientes_ingredienteId_fkey" FOREIGN KEY ("ingredienteId") REFERENCES "ingredientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_auditoria" ADD CONSTRAINT "log_auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
