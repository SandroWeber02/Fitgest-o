import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../../core/database/prisma.js';
import { tenantId } from '../../core/auth/guards.js';
import { AppError } from '../../core/errors/app-error.js';

const planoSchema = z.object({ nome: z.string().min(2), descricao: z.string().optional(), valor: z.coerce.number().positive(), duracaoMeses: z.coerce.number().int().positive(), ativo: z.boolean().optional() });
const matriculaSchema = z.object({ alunoId: z.string().uuid(), planoId: z.string().uuid(), dataInicio: z.coerce.date(), valorContratado: z.coerce.number().positive().optional() });
const mensalidadeQuery = z.object({ alunoId: z.string().uuid().optional(), status: z.enum(['PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO']).optional(), inicio: z.coerce.date().optional(), fim: z.coerce.date().optional() });
const addMonths = (date: Date, months: number) => { const d = new Date(date); d.setUTCMonth(d.getUTCMonth() + months); return d; };

export async function billingRoutes(app: FastifyInstance) {
  app.get('/planos', async (request) => prisma.plano.findMany({ where: { academiaId: tenantId(request) }, orderBy: { valor: 'asc' } }));
  app.post('/planos', async (request, reply) => reply.status(201).send(await prisma.plano.create({ data: { ...planoSchema.parse(request.body), academiaId: tenantId(request) } })));
  app.patch('/planos/:id', async (request) => { const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const r = await prisma.plano.updateMany({ where: { id, academiaId: tenantId(request) }, data: planoSchema.partial().parse(request.body) }); if (!r.count) throw new AppError('Plano não encontrado', 404); return prisma.plano.findUnique({ where: { id } }); });

  app.get('/matriculas', async (request) => prisma.matricula.findMany({ where: { academiaId: tenantId(request) }, include: { aluno: true, plano: true }, orderBy: { createdAt: 'desc' } }));
  app.post('/matriculas', async (request, reply) => {
    const a = tenantId(request), input = matriculaSchema.parse(request.body);
    const [aluno, plano] = await Promise.all([prisma.aluno.findFirst({ where: { id: input.alunoId, academiaId: a } }), prisma.plano.findFirst({ where: { id: input.planoId, academiaId: a, ativo: true } })]);
    if (!aluno || !plano) throw new AppError('Aluno ou plano inválido', 422, 'INVALID_RELATION');
    const valor = new Prisma.Decimal(input.valorContratado ?? plano.valor); const dataFim = addMonths(input.dataInicio, plano.duracaoMeses);
    const matricula = await prisma.$transaction(async (tx) => {
      const m = await tx.matricula.create({ data: { academiaId: a, alunoId: aluno.id, planoId: plano.id, dataInicio: input.dataInicio, dataFim, valorContratado: valor } });
      const totalCentavos = Math.round(Number(valor) * 100), base = Math.floor(totalCentavos / plano.duracaoMeses), remainder = totalCentavos - base * plano.duracaoMeses;
      await tx.mensalidade.createMany({ data: Array.from({ length: plano.duracaoMeses }, (_, i) => ({ academiaId: a, alunoId: aluno.id, matriculaId: m.id, valor: new Prisma.Decimal((base + (i === plano.duracaoMeses - 1 ? remainder : 0)) / 100), vencimento: addMonths(input.dataInicio, i) })) });
      return m;
    });
    return reply.status(201).send(matricula);
  });
  app.post('/matriculas/:id/:acao', async (request) => { const { id, acao } = z.object({ id: z.string().uuid(), acao: z.enum(['cancelar', 'trancar', 'reativar']) }).parse(request.params); const status = acao === 'cancelar' ? 'CANCELADO' : acao === 'trancar' ? 'TRANCADO' : 'ATIVO'; const r = await prisma.matricula.updateMany({ where: { id, academiaId: tenantId(request) }, data: { status } }); if (!r.count) throw new AppError('Matrícula não encontrada', 404); return { success: true }; });

  app.get('/mensalidades', async (request) => { const a = tenantId(request), q = mensalidadeQuery.parse(request.query); await prisma.mensalidade.updateMany({ where: { academiaId: a, status: 'PENDENTE', vencimento: { lt: new Date() } }, data: { status: 'ATRASADO' } }); return prisma.mensalidade.findMany({ where: { academiaId: a, alunoId: q.alunoId, status: q.status, vencimento: q.inicio || q.fim ? { gte: q.inicio, lte: q.fim } : undefined }, include: { aluno: { select: { id: true, nome: true } }, matricula: { include: { plano: { select: { nome: true } } } } }, orderBy: { vencimento: 'desc' } }); });
  app.post('/mensalidades/:id/registrar-pagamento', async (request) => { const { id } = z.object({ id: z.string().uuid() }).parse(request.params), input = z.object({ formaPagamento: z.enum(['DINHEIRO', 'PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'TRANSFERENCIA', 'OUTRO']), dataPagamento: z.coerce.date().default(() => new Date()) }).parse(request.body); const r = await prisma.mensalidade.updateMany({ where: { id, academiaId: tenantId(request), status: { in: ['PENDENTE', 'ATRASADO'] } }, data: { status: 'PAGO', ...input } }); if (!r.count) throw new AppError('Mensalidade não encontrada ou já finalizada', 409); return { success: true }; });
  app.post('/mensalidades/:id/cancelar', async (request) => { const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const r = await prisma.mensalidade.updateMany({ where: { id, academiaId: tenantId(request), status: { not: 'PAGO' } }, data: { status: 'CANCELADO' } }); if (!r.count) throw new AppError('Mensalidade não encontrada ou paga', 409); return { success: true }; });
}
