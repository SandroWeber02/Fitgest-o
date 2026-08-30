import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../core/database/prisma.js';
import { tenantId } from '../../core/auth/guards.js';
import { AppError } from '../../core/errors/app-error.js';

const aulaSchema = z.object({ nome: z.string().min(2), descricao: z.string().optional(), professorId: z.string().uuid().optional(), capacidade: z.number().int().positive(), ativo: z.boolean().optional() });
const horarioSchema = z.object({ diaSemana: z.enum(['DOMINGO', 'SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO']), horaInicio: z.coerce.date(), horaFim: z.coerce.date() });
const expenseSchema = z.object({ descricao: z.string().min(2), categoria: z.string().min(2), valor: z.coerce.number().positive(), vencimento: z.coerce.date(), dataPagamento: z.coerce.date().optional(), status: z.enum(['PENDENTE', 'PAGO', 'ATRASADO', 'CANCELADO']).optional() });
const incomeSchema = z.object({ descricao: z.string().min(2), categoria: z.string().min(2), valor: z.coerce.number().positive(), dataCompetencia: z.coerce.date(), dataRecebimento: z.coerce.date().optional(), status: z.enum(['PENDENTE', 'RECEBIDO', 'CANCELADO']).optional() });

export async function classesFinanceRoutes(app: FastifyInstance) {
  app.get('/aulas', async (request) => prisma.aula.findMany({ where: { academiaId: tenantId(request) }, include: { professor: { select: { id: true, nome: true } }, horarios: { orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }] } }, orderBy: { nome: 'asc' } }));
  app.post('/aulas', async (request, reply) => { const input = aulaSchema.parse(request.body), a = tenantId(request); if (input.professorId && !await prisma.funcionario.findFirst({ where: { id: input.professorId, academiaId: a } })) throw new AppError('Professor inválido', 422); return reply.status(201).send(await prisma.aula.create({ data: { ...input, academiaId: a } })); });
  app.post('/aulas/:id/horarios', async (request, reply) => { const { id } = z.object({ id: z.string().uuid() }).parse(request.params), a = tenantId(request); if (!await prisma.aula.findFirst({ where: { id, academiaId: a } })) throw new AppError('Aula não encontrada', 404); return reply.status(201).send(await prisma.horarioAula.create({ data: { ...horarioSchema.parse(request.body), aulaId: id, academiaId: a } })); });
  app.delete('/aulas/:id/horarios/:horarioId', async (request) => { const { id, horarioId } = z.object({ id: z.string().uuid(), horarioId: z.string().uuid() }).parse(request.params); const r = await prisma.horarioAula.deleteMany({ where: { id: horarioId, aulaId: id, academiaId: tenantId(request) } }); if (!r.count) throw new AppError('Horário não encontrado', 404); return { success: true }; });
  app.get('/despesas', async (request) => prisma.despesa.findMany({ where: { academiaId: tenantId(request) }, orderBy: { vencimento: 'desc' } }));
  app.post('/despesas', async (request, reply) => reply.status(201).send(await prisma.despesa.create({ data: { ...expenseSchema.parse(request.body), academiaId: tenantId(request) } })));
  app.post('/despesas/:id/registrar-pagamento', async (request) => { const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const r = await prisma.despesa.updateMany({ where: { id, academiaId: tenantId(request), status: { in: ['PENDENTE', 'ATRASADO'] } }, data: { status: 'PAGO', dataPagamento: new Date() } }); if (!r.count) throw new AppError('Despesa não encontrada', 404); return { success: true }; });
  app.get('/entradas', async (request) => prisma.entradaFinanceira.findMany({ where: { academiaId: tenantId(request) }, orderBy: { dataCompetencia: 'desc' } }));
  app.post('/entradas', async (request, reply) => reply.status(201).send(await prisma.entradaFinanceira.create({ data: { ...incomeSchema.parse(request.body), academiaId: tenantId(request) } })));
}
