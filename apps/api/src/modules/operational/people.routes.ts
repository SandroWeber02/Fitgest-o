import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../core/database/prisma.js';
import { tenantId } from '../../core/auth/guards.js';
import { AppError } from '../../core/errors/app-error.js';

const pageSchema = z.object({ page: z.coerce.number().int().positive().default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), busca: z.string().optional() });
const alunoSchema = z.object({ nome: z.string().min(2), cpf: z.string().optional(), dataNascimento: z.coerce.date().optional(), telefone: z.string().optional(), email: z.string().email().optional(), endereco: z.string().optional(), dataMatricula: z.coerce.date().optional(), status: z.enum(['ATIVO', 'INATIVO', 'TRANCADO']).optional() });
const funcionarioSchema = z.object({ nome: z.string().min(2), cpf: z.string().optional(), telefone: z.string().optional(), email: z.string().email().optional(), cargo: z.string().min(2), dataAdmissao: z.coerce.date(), ativo: z.boolean().optional() });

export async function peopleRoutes(app: FastifyInstance) {
  app.get('/alunos', async (request) => {
    const a = tenantId(request); const q = pageSchema.parse(request.query);
    const where = { academiaId: a, ...(q.busca ? { nome: { contains: q.busca, mode: 'insensitive' as const } } : {}) };
    const [data, total] = await prisma.$transaction([prisma.aluno.findMany({ where, orderBy: { nome: 'asc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }), prisma.aluno.count({ where })]);
    return { data, total, page: q.page, pageSize: q.pageSize };
  });
  app.post('/alunos', async (request, reply) => reply.status(201).send(await prisma.aluno.create({ data: { ...alunoSchema.parse(request.body), academiaId: tenantId(request) } })));
  app.get('/alunos/:id', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const data = await prisma.aluno.findFirst({ where: { id, academiaId: tenantId(request) }, include: { matriculas: { include: { plano: true }, orderBy: { dataInicio: 'desc' } }, mensalidades: { orderBy: { vencimento: 'desc' }, take: 12 } } });
    if (!data) throw new AppError('Aluno não encontrado', 404, 'NOT_FOUND'); return data;
  });
  app.patch('/alunos/:id', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const data = alunoSchema.partial().parse(request.body);
    const result = await prisma.aluno.updateMany({ where: { id, academiaId: tenantId(request) }, data });
    if (!result.count) throw new AppError('Aluno não encontrado', 404, 'NOT_FOUND'); return prisma.aluno.findUnique({ where: { id } });
  });

  app.get('/funcionarios', async (request) => prisma.funcionario.findMany({ where: { academiaId: tenantId(request) }, orderBy: { nome: 'asc' } }));
  app.post('/funcionarios', async (request, reply) => reply.status(201).send(await prisma.funcionario.create({ data: { ...funcionarioSchema.parse(request.body), academiaId: tenantId(request) } })));
  app.get('/funcionarios/:id', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const data = await prisma.funcionario.findFirst({ where: { id, academiaId: tenantId(request) } });
    if (!data) throw new AppError('Funcionário não encontrado', 404, 'NOT_FOUND'); return data;
  });
  app.patch('/funcionarios/:id', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params); const result = await prisma.funcionario.updateMany({ where: { id, academiaId: tenantId(request) }, data: funcionarioSchema.partial().parse(request.body) });
    if (!result.count) throw new AppError('Funcionário não encontrado', 404, 'NOT_FOUND'); return prisma.funcionario.findUnique({ where: { id } });
  });
}
