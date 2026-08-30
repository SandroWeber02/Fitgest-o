-- Database-level invariants complement tenant filters in the API.
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_tenant_role_check"
CHECK (("role" = 'SUPER_ADMIN' AND "academiaId" IS NULL) OR ("role" <> 'SUPER_ADMIN' AND "academiaId" IS NOT NULL));

ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_student_link_check"
CHECK ("role" <> 'ALUNO' OR "alunoId" IS NOT NULL);

ALTER TABLE "Plano" ADD CONSTRAINT "Plano_positive_values_check"
CHECK ("valor" > 0 AND "duracaoMeses" > 0);

ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_dates_values_check"
CHECK ("dataFim" >= "dataInicio" AND "valorContratado" > 0);

ALTER TABLE "Mensalidade" ADD CONSTRAINT "Mensalidade_positive_value_check" CHECK ("valor" > 0);
ALTER TABLE "Despesa" ADD CONSTRAINT "Despesa_positive_value_check" CHECK ("valor" > 0);
ALTER TABLE "EntradaFinanceira" ADD CONSTRAINT "Entrada_positive_value_check" CHECK ("valor" > 0);
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_positive_capacity_check" CHECK ("capacidade" > 0);
ALTER TABLE "HorarioAula" ADD CONSTRAINT "HorarioAula_range_check" CHECK ("horaFim" > "horaInicio");
ALTER TABLE "ExercicioTreino" ADD CONSTRAINT "ExercicioTreino_values_check"
CHECK ("ordem" > 0 AND ("carga" IS NULL OR "carga" >= 0) AND ("intervaloSegundos" IS NULL OR "intervaloSegundos" > 0));
