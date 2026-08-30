import type { FastifyInstance } from 'fastify';
import { authenticate, allowRoles, tenantId } from '../../core/auth/guards.js';
import { prisma } from '../../core/database/prisma.js';
import { AppError } from '../../core/errors/app-error.js';

export async function studentRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate); app.addHook('preHandler', allowRoles('ALUNO'));
  const identity = (request: Parameters<typeof tenantId>[0]) => { const alunoId = request.authUser.alunoId; if (!alunoId) throw new AppError('Usuário sem aluno associado', 403); return { id: alunoId, academiaId: tenantId(request) }; };
  app.get('/perfil', async (request) => prisma.aluno.findFirst({ where: identity(request), select: { id: true, nome: true, cpf: true, dataNascimento: true, telefone: true, email: true, endereco: true, dataMatricula: true, status: true } }));
  app.get('/plano', async (request) => { const identityData = identity(request); return prisma.matricula.findFirst({ where: { academiaId: identityData.academiaId, alunoId: identityData.id, status: 'ATIVO' }, include: { plano: true }, orderBy: { dataInicio: 'desc' } }); });
  app.get('/mensalidades', async (request) => prisma.mensalidade.findMany({ where: { academiaId: tenantId(request), alunoId: identity(request).id }, orderBy: { vencimento: 'desc' } }));
  app.get('/treino', async (request) => prisma.fichaTreino.findFirst({ where: { academiaId: tenantId(request), alunoId: identity(request).id, ativo: true }, include: { dias: { include: { exercicios: { include: { exercicio: true }, orderBy: { ordem: 'asc' } } }, orderBy: { ordem: 'asc' } } }, orderBy: { dataInicio: 'desc' } }));
  app.get('/aulas', async (request) => prisma.aula.findMany({ where: { academiaId: tenantId(request), ativo: true }, include: { horarios: true, professor: { select: { nome: true } } } }));
  app.get('/dashboard', async (request) => { const id = identity(request); const [plano, pendentes, treino] = await Promise.all([prisma.matricula.findFirst({ where: { academiaId: id.academiaId, alunoId: id.id, status: 'ATIVO' }, include: { plano: true } }), prisma.mensalidade.count({ where: { academiaId: id.academiaId, alunoId: id.id, status: { in: ['PENDENTE', 'ATRASADO'] } } }), prisma.fichaTreino.findFirst({ where: { academiaId: id.academiaId, alunoId: id.id, ativo: true }, select: { id: true, nome: true, objetivo: true } })]); return { plano, mensalidadesEmAberto: pendentes, treino }; });
}
