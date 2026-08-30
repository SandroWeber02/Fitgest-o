-- CreateEnum
CREATE TYPE "public"."AcademiaStatus" AS ENUM ('ATIVA', 'INATIVA');

-- CreateEnum
CREATE TYPE "public"."UsuarioRole" AS ENUM ('SUPER_ADMIN', 'ADMIN_ACADEMIA', 'FUNCIONARIO', 'ALUNO');

-- CreateEnum
CREATE TYPE "public"."Permissao" AS ENUM ('ALUNOS_GERENCIAR', 'MENSALIDADES_GERENCIAR', 'TREINOS_GERENCIAR', 'AULAS_GERENCIAR', 'FINANCEIRO_VISUALIZAR', 'FINANCEIRO_GERENCIAR');

-- CreateEnum
CREATE TYPE "public"."AlunoStatus" AS ENUM ('ATIVO', 'INATIVO', 'TRANCADO');

-- CreateEnum
CREATE TYPE "public"."MatriculaStatus" AS ENUM ('ATIVO', 'VENCIDO', 'CANCELADO', 'TRANCADO');

-- CreateEnum
CREATE TYPE "public"."MensalidadeStatus" AS ENUM ('PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "public"."FormaPagamento" AS ENUM ('DINHEIRO', 'PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'TRANSFERENCIA', 'OUTRO');

-- CreateEnum
CREATE TYPE "public"."DiaSemana" AS ENUM ('DOMINGO', 'SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO');

-- CreateEnum
CREATE TYPE "public"."DespesaStatus" AS ENUM ('PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "public"."EntradaStatus" AS ENUM ('PENDENTE', 'RECEBIDO', 'CANCELADO');

-- CreateTable
CREATE TABLE "public"."Academia" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeFantasia" TEXT NOT NULL,
    "cnpj" TEXT,
    "telefone" TEXT,
    "email" TEXT NOT NULL,
    "endereco" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "cep" TEXT,
    "logoUrl" TEXT,
    "status" "public"."AcademiaStatus" NOT NULL DEFAULT 'ATIVA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Academia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Usuario" (
    "id" UUID NOT NULL,
    "academiaId" UUID,
    "alunoId" UUID,
    "funcionarioId" UUID,
    "nome" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "public"."UsuarioRole" NOT NULL,
    "permissoes" "public"."Permissao"[] DEFAULT ARRAY[]::"public"."Permissao"[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RefreshToken" (
    "id" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Aluno" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" TEXT,
    "dataNascimento" DATE,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "dataMatricula" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "public"."AlunoStatus" NOT NULL DEFAULT 'ATIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aluno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Funcionario" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "cargo" TEXT NOT NULL,
    "dataAdmissao" DATE NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Funcionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Plano" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "valor" DECIMAL(12,2) NOT NULL,
    "duracaoMeses" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plano_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Matricula" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "alunoId" UUID NOT NULL,
    "planoId" UUID NOT NULL,
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE NOT NULL,
    "valorContratado" DECIMAL(12,2) NOT NULL,
    "status" "public"."MatriculaStatus" NOT NULL DEFAULT 'ATIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Matricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Mensalidade" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "alunoId" UUID NOT NULL,
    "matriculaId" UUID NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "vencimento" DATE NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "status" "public"."MensalidadeStatus" NOT NULL DEFAULT 'PENDENTE',
    "formaPagamento" "public"."FormaPagamento",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mensalidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Exercicio" (
    "id" UUID NOT NULL,
    "academiaId" UUID,
    "nome" TEXT NOT NULL,
    "grupoMuscular" TEXT NOT NULL,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Exercicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FichaTreino" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "alunoId" UUID NOT NULL,
    "professorId" UUID,
    "nome" TEXT NOT NULL,
    "objetivo" TEXT,
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FichaTreino_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TreinoDia" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "fichaTreinoId" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TreinoDia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ExercicioTreino" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "treinoDiaId" UUID NOT NULL,
    "exercicioId" UUID NOT NULL,
    "ordem" INTEGER NOT NULL,
    "series" TEXT NOT NULL,
    "repeticoes" TEXT NOT NULL,
    "carga" DECIMAL(8,2),
    "intervaloSegundos" INTEGER,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExercicioTreino_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Aula" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "professorId" UUID,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "capacidade" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HorarioAula" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "aulaId" UUID NOT NULL,
    "diaSemana" "public"."DiaSemana" NOT NULL,
    "horaInicio" TIME(0) NOT NULL,
    "horaFim" TIME(0) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HorarioAula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Despesa" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "vencimento" DATE NOT NULL,
    "dataPagamento" TIMESTAMP(3),
    "status" "public"."DespesaStatus" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Despesa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."EntradaFinanceira" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "dataCompetencia" DATE NOT NULL,
    "dataRecebimento" TIMESTAMP(3),
    "status" "public"."EntradaStatus" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntradaFinanceira_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RegistroEvolucao" (
    "id" UUID NOT NULL,
    "academiaId" UUID NOT NULL,
    "alunoId" UUID NOT NULL,
    "dataAvaliacao" DATE NOT NULL,
    "peso" DECIMAL(6,2),
    "percentualGordura" DECIMAL(5,2),
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegistroEvolucao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Academia_slug_key" ON "public"."Academia"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Academia_cnpj_key" ON "public"."Academia"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_alunoId_key" ON "public"."Usuario"("alunoId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_funcionarioId_key" ON "public"."Usuario"("funcionarioId");

-- CreateIndex
CREATE INDEX "Usuario_academiaId_role_ativo_idx" ON "public"."Usuario"("academiaId", "role", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_academiaId_username_key" ON "public"."Usuario"("academiaId", "username");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "public"."RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_usuarioId_expiresAt_idx" ON "public"."RefreshToken"("usuarioId", "expiresAt");

-- CreateIndex
CREATE INDEX "Aluno_academiaId_status_nome_idx" ON "public"."Aluno"("academiaId", "status", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_academiaId_id_key" ON "public"."Aluno"("academiaId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Aluno_academiaId_cpf_key" ON "public"."Aluno"("academiaId", "cpf");

-- CreateIndex
CREATE INDEX "Funcionario_academiaId_ativo_nome_idx" ON "public"."Funcionario"("academiaId", "ativo", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "Funcionario_academiaId_id_key" ON "public"."Funcionario"("academiaId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Funcionario_academiaId_cpf_key" ON "public"."Funcionario"("academiaId", "cpf");

-- CreateIndex
CREATE INDEX "Plano_academiaId_ativo_idx" ON "public"."Plano"("academiaId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "Plano_academiaId_id_key" ON "public"."Plano"("academiaId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Plano_academiaId_nome_key" ON "public"."Plano"("academiaId", "nome");

-- CreateIndex
CREATE INDEX "Matricula_academiaId_status_dataFim_idx" ON "public"."Matricula"("academiaId", "status", "dataFim");

-- CreateIndex
CREATE INDEX "Matricula_academiaId_alunoId_idx" ON "public"."Matricula"("academiaId", "alunoId");

-- CreateIndex
CREATE UNIQUE INDEX "Matricula_academiaId_id_key" ON "public"."Matricula"("academiaId", "id");

-- CreateIndex
CREATE INDEX "Mensalidade_academiaId_status_vencimento_idx" ON "public"."Mensalidade"("academiaId", "status", "vencimento");

-- CreateIndex
CREATE INDEX "Mensalidade_academiaId_alunoId_vencimento_idx" ON "public"."Mensalidade"("academiaId", "alunoId", "vencimento");

-- CreateIndex
CREATE UNIQUE INDEX "Mensalidade_academiaId_id_key" ON "public"."Mensalidade"("academiaId", "id");

-- CreateIndex
CREATE INDEX "Exercicio_academiaId_ativo_nome_idx" ON "public"."Exercicio"("academiaId", "ativo", "nome");

-- CreateIndex
CREATE INDEX "FichaTreino_academiaId_alunoId_ativo_idx" ON "public"."FichaTreino"("academiaId", "alunoId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "FichaTreino_academiaId_id_key" ON "public"."FichaTreino"("academiaId", "id");

-- CreateIndex
CREATE INDEX "TreinoDia_academiaId_fichaTreinoId_idx" ON "public"."TreinoDia"("academiaId", "fichaTreinoId");

-- CreateIndex
CREATE UNIQUE INDEX "TreinoDia_academiaId_id_key" ON "public"."TreinoDia"("academiaId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TreinoDia_fichaTreinoId_ordem_key" ON "public"."TreinoDia"("fichaTreinoId", "ordem");

-- CreateIndex
CREATE INDEX "ExercicioTreino_academiaId_treinoDiaId_idx" ON "public"."ExercicioTreino"("academiaId", "treinoDiaId");

-- CreateIndex
CREATE UNIQUE INDEX "ExercicioTreino_treinoDiaId_ordem_key" ON "public"."ExercicioTreino"("treinoDiaId", "ordem");

-- CreateIndex
CREATE INDEX "Aula_academiaId_ativo_nome_idx" ON "public"."Aula"("academiaId", "ativo", "nome");

-- CreateIndex
CREATE UNIQUE INDEX "Aula_academiaId_id_key" ON "public"."Aula"("academiaId", "id");

-- CreateIndex
CREATE INDEX "HorarioAula_academiaId_diaSemana_horaInicio_idx" ON "public"."HorarioAula"("academiaId", "diaSemana", "horaInicio");

-- CreateIndex
CREATE INDEX "Despesa_academiaId_status_vencimento_idx" ON "public"."Despesa"("academiaId", "status", "vencimento");

-- CreateIndex
CREATE UNIQUE INDEX "Despesa_academiaId_id_key" ON "public"."Despesa"("academiaId", "id");

-- CreateIndex
CREATE INDEX "EntradaFinanceira_academiaId_status_dataCompetencia_idx" ON "public"."EntradaFinanceira"("academiaId", "status", "dataCompetencia");

-- CreateIndex
CREATE UNIQUE INDEX "EntradaFinanceira_academiaId_id_key" ON "public"."EntradaFinanceira"("academiaId", "id");

-- CreateIndex
CREATE INDEX "RegistroEvolucao_academiaId_alunoId_dataAvaliacao_idx" ON "public"."RegistroEvolucao"("academiaId", "alunoId", "dataAvaliacao");

-- AddForeignKey
ALTER TABLE "public"."Usuario" ADD CONSTRAINT "Usuario_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Usuario" ADD CONSTRAINT "Usuario_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "public"."Aluno"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Usuario" ADD CONSTRAINT "Usuario_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "public"."Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RefreshToken" ADD CONSTRAINT "RefreshToken_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "public"."Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Aluno" ADD CONSTRAINT "Aluno_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Funcionario" ADD CONSTRAINT "Funcionario_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Plano" ADD CONSTRAINT "Plano_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Matricula" ADD CONSTRAINT "Matricula_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Matricula" ADD CONSTRAINT "Matricula_academiaId_alunoId_fkey" FOREIGN KEY ("academiaId", "alunoId") REFERENCES "public"."Aluno"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Matricula" ADD CONSTRAINT "Matricula_academiaId_planoId_fkey" FOREIGN KEY ("academiaId", "planoId") REFERENCES "public"."Plano"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Mensalidade" ADD CONSTRAINT "Mensalidade_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Mensalidade" ADD CONSTRAINT "Mensalidade_academiaId_alunoId_fkey" FOREIGN KEY ("academiaId", "alunoId") REFERENCES "public"."Aluno"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Mensalidade" ADD CONSTRAINT "Mensalidade_academiaId_matriculaId_fkey" FOREIGN KEY ("academiaId", "matriculaId") REFERENCES "public"."Matricula"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Exercicio" ADD CONSTRAINT "Exercicio_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FichaTreino" ADD CONSTRAINT "FichaTreino_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FichaTreino" ADD CONSTRAINT "FichaTreino_academiaId_alunoId_fkey" FOREIGN KEY ("academiaId", "alunoId") REFERENCES "public"."Aluno"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FichaTreino" ADD CONSTRAINT "FichaTreino_academiaId_professorId_fkey" FOREIGN KEY ("academiaId", "professorId") REFERENCES "public"."Funcionario"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TreinoDia" ADD CONSTRAINT "TreinoDia_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TreinoDia" ADD CONSTRAINT "TreinoDia_academiaId_fichaTreinoId_fkey" FOREIGN KEY ("academiaId", "fichaTreinoId") REFERENCES "public"."FichaTreino"("academiaId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ExercicioTreino" ADD CONSTRAINT "ExercicioTreino_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ExercicioTreino" ADD CONSTRAINT "ExercicioTreino_academiaId_treinoDiaId_fkey" FOREIGN KEY ("academiaId", "treinoDiaId") REFERENCES "public"."TreinoDia"("academiaId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ExercicioTreino" ADD CONSTRAINT "ExercicioTreino_exercicioId_fkey" FOREIGN KEY ("exercicioId") REFERENCES "public"."Exercicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Aula" ADD CONSTRAINT "Aula_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Aula" ADD CONSTRAINT "Aula_academiaId_professorId_fkey" FOREIGN KEY ("academiaId", "professorId") REFERENCES "public"."Funcionario"("academiaId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HorarioAula" ADD CONSTRAINT "HorarioAula_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HorarioAula" ADD CONSTRAINT "HorarioAula_academiaId_aulaId_fkey" FOREIGN KEY ("academiaId", "aulaId") REFERENCES "public"."Aula"("academiaId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Despesa" ADD CONSTRAINT "Despesa_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EntradaFinanceira" ADD CONSTRAINT "EntradaFinanceira_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RegistroEvolucao" ADD CONSTRAINT "RegistroEvolucao_academiaId_fkey" FOREIGN KEY ("academiaId") REFERENCES "public"."Academia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RegistroEvolucao" ADD CONSTRAINT "RegistroEvolucao_academiaId_alunoId_fkey" FOREIGN KEY ("academiaId", "alunoId") REFERENCES "public"."Aluno"("academiaId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
