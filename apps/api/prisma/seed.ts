import argon2 from 'argon2';
import { PrismaClient, Prisma, type Aluno, type Exercicio } from '@prisma/client';

if (process.env.NODE_ENV === 'production') throw new Error('Seed bloqueado em produção');
const prisma = new PrismaClient();
const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
const academia = await prisma.academia.upsert({ where: { slug: 'strongfit' }, update: { status: 'ATIVA' }, create: { slug: 'strongfit', nome: 'Academia StrongFit Ltda', nomeFantasia: 'Academia StrongFit', telefone: '(11) 99999-0000', email: 'contato@strongfit.test', endereco: 'Rua da Força, 100', cidade: 'São Paulo', estado: 'SP', cep: '01000-000' } });
await prisma.usuario.upsert({ where: { academiaId_username: { academiaId: academia.id, username: 'admin' } }, update: { passwordHash, ativo: true }, create: { academiaId: academia.id, nome: 'Administrador StrongFit', username: 'admin', email: 'admin@strongfit.test', passwordHash, role: 'ADMIN_ACADEMIA' } });
const superAdmin = await prisma.usuario.findFirst({ where: { academiaId: null, username: 'superadmin' } });
if (!superAdmin) await prisma.usuario.create({ data: { nome: 'Administrador SaaS', username: 'superadmin', email: 'superadmin@saasfit.test', passwordHash, role: 'SUPER_ADMIN' } });

let professor = await prisma.funcionario.findFirst({ where: { academiaId: academia.id, nome: 'João Professor' } });
professor ??= await prisma.funcionario.create({ data: { academiaId: academia.id, nome: 'João Professor', cpf: '11111111111', telefone: '(11) 98888-0001', email: 'joao@strongfit.test', cargo: 'Professor', dataAdmissao: new Date('2025-01-10'), ativo: true } });
if (!await prisma.funcionario.findFirst({ where: { academiaId: academia.id, nome: 'Maria Recepção' } })) await prisma.funcionario.create({ data: { academiaId: academia.id, nome: 'Maria Recepção', cpf: '22222222222', telefone: '(11) 98888-0002', email: 'maria@strongfit.test', cargo: 'Recepcionista', dataAdmissao: new Date('2025-02-03'), ativo: true } });

const planData = [['Mensal', 100, 1], ['Trimestral', 270, 3], ['Semestral', 500, 6]] as const;
const plans = [];
for (const [nome, valor, duracaoMeses] of planData) plans.push(await prisma.plano.upsert({ where: { academiaId_nome: { academiaId: academia.id, nome } }, update: { valor, duracaoMeses, ativo: true }, create: { academiaId: academia.id, nome, descricao: `Plano ${nome.toLowerCase()}`, valor, duracaoMeses } }));

const exerciseData = [['Supino reto','Peito'],['Supino inclinado','Peito'],['Agachamento','Pernas'],['Leg Press','Pernas'],['Rosca direta','Bíceps'],['Tríceps pulley','Tríceps'],['Puxada frontal','Costas'],['Remada baixa','Costas']] as const;
const exercises: Exercicio[] = [];
for (const [nome, grupoMuscular] of exerciseData) { let exercise = await prisma.exercicio.findFirst({ where: { academiaId: null, nome } }); exercise ??= await prisma.exercicio.create({ data: { nome, grupoMuscular, descricao: 'Exercício do catálogo SaasFit' } }); exercises.push(exercise); }

const studentNames = ['Ana Souza', 'Bruno Lima', 'Carla Mendes', 'Diego Alves', 'Elisa Rocha'];
const students: Aluno[] = [];
for (let i = 0; i < studentNames.length; i++) { const nome = studentNames[i]!; let student = await prisma.aluno.findFirst({ where: { academiaId: academia.id, nome } }); student ??= await prisma.aluno.create({ data: { academiaId: academia.id, nome, cpf: `3000000000${i}`, dataNascimento: new Date(1990 + i, i, 10 + i), telefone: `(11) 97777-000${i}`, email: `aluno${i + 1}@strongfit.test`, dataMatricula: new Date(2026, 7, 1 + i) } }); students.push(student); }

if (!await prisma.matricula.findFirst({ where: { academiaId: academia.id } })) {
  for (let i = 0; i < students.length; i++) { const student = students[i]!, plan = plans[i % plans.length]!; const start = new Date(Date.UTC(2026, 7, 5 + i)); const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + plan.duracaoMeses); const enrollment = await prisma.matricula.create({ data: { academiaId: academia.id, alunoId: student.id, planoId: plan.id, dataInicio: start, dataFim: end, valorContratado: plan.valor } }); await prisma.mensalidade.create({ data: { academiaId: academia.id, alunoId: student.id, matriculaId: enrollment.id, valor: new Prisma.Decimal(Number(plan.valor) / plan.duracaoMeses), vencimento: new Date(Date.UTC(2026, 7, 10 + i)), status: i < 2 ? 'PAGO' : i === 2 ? 'ATRASADO' : 'PENDENTE', dataPagamento: i < 2 ? new Date(Date.UTC(2026, 7, 9 + i)) : null, formaPagamento: i < 2 ? 'PIX' : null } }); }
}

if (!await prisma.fichaTreino.findFirst({ where: { academiaId: academia.id, alunoId: students[0]!.id } })) {
  await prisma.$transaction(async (tx) => {
    const ficha = await tx.fichaTreino.create({ data: { academiaId: academia.id, alunoId: students[0]!.id, professorId: professor.id, nome: 'Treino ABC', objetivo: 'Hipertrofia e condicionamento', dataInicio: new Date('2026-08-01'), ativo: true } });
    const definitions = [
      { nome: 'Treino A — Peito + Tríceps', exercicios: [exercises[0]!, exercises[5]!] },
      { nome: 'Treino B — Costas + Bíceps', exercicios: [exercises[6]!, exercises[4]!] },
      { nome: 'Treino C — Pernas', exercicios: [exercises[2]!, exercises[3]!] },
    ];
    for (let index = 0; index < definitions.length; index++) {
      const definition = definitions[index]!;
      const dia = await tx.treinoDia.create({ data: { academiaId: academia.id, fichaTreinoId: ficha.id, nome: definition.nome, ordem: index + 1 } });
      await tx.exercicioTreino.createMany({ data: definition.exercicios.map((exercise, exerciseIndex) => ({ academiaId: academia.id, treinoDiaId: dia.id, exercicioId: exercise.id, ordem: exerciseIndex + 1, series: exerciseIndex ? '3' : '4', repeticoes: exerciseIndex ? '12' : '10' })) });
    }
  });
}

if (!await prisma.aula.findFirst({ where: { academiaId: academia.id } })) {
  const aula = await prisma.aula.create({ data: { academiaId: academia.id, professorId: professor.id, nome: 'Funcional', descricao: 'Treino funcional em grupo', capacidade: 20 } });
  await prisma.horarioAula.createMany({ data: [{ academiaId: academia.id, aulaId: aula.id, diaSemana: 'SEGUNDA', horaInicio: new Date('1970-01-01T18:00:00Z'), horaFim: new Date('1970-01-01T19:00:00Z') }, { academiaId: academia.id, aulaId: aula.id, diaSemana: 'QUARTA', horaInicio: new Date('1970-01-01T18:00:00Z'), horaFim: new Date('1970-01-01T19:00:00Z') }] });
}
if (!await prisma.despesa.findFirst({ where: { academiaId: academia.id } })) await prisma.despesa.createMany({ data: [{ academiaId: academia.id, descricao: 'Aluguel', categoria: 'Estrutura', valor: 4500, vencimento: new Date('2026-08-10'), dataPagamento: new Date('2026-08-09'), status: 'PAGO' }, { academiaId: academia.id, descricao: 'Energia elétrica', categoria: 'Utilidades', valor: 820, vencimento: new Date('2026-08-25'), status: 'PENDENTE' }] });
if (!await prisma.entradaFinanceira.findFirst({ where: { academiaId: academia.id } })) await prisma.entradaFinanceira.create({ data: { academiaId: academia.id, descricao: 'Venda de produtos', categoria: 'Loja', valor: 350, dataCompetencia: new Date('2026-08-15'), dataRecebimento: new Date('2026-08-15'), status: 'RECEBIDO' } });

const first = students[0]!;
await prisma.usuario.upsert({ where: { academiaId_username: { academiaId: academia.id, username: 'aluno' } }, update: { passwordHash, alunoId: first.id, ativo: true }, create: { academiaId: academia.id, alunoId: first.id, nome: first.nome, username: 'aluno', email: first.email, passwordHash, role: 'ALUNO' } });
console.info(`Seed concluído. Academia: strongfit | admin/aluno | senha: ${password}`);
await prisma.$disconnect();
