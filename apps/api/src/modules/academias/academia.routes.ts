import type { FastifyInstance } from 'fastify';
import argon2 from 'argon2';
import { z } from 'zod';
import { prisma } from '../../core/database/prisma.js';
import { authenticate, allowRoles } from '../../core/auth/guards.js';
import { AppError } from '../../core/errors/app-error.js';

const createSchema = z.object({
  slug: z.string().min(2).max(60).regex(/^[a-z0-9-]+$/), nome: z.string().min(2), nomeFantasia: z.string().min(2),
  cnpj: z.string().optional(), telefone: z.string().optional(), email: z.string().email(), endereco: z.string().optional(),
  admin: z.object({ nome: z.string().min(2), username: z.string().min(2), email: z.string().email().optional(), senha: z.string().min(8) }),
});

export async function academiaRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);
  app.addHook('preHandler', allowRoles('SUPER_ADMIN'));
  app.get('/academias', async () => prisma.academia.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, slug: true, nome: true, nomeFantasia: true, email: true, status: true, createdAt: true, _count: { select: { alunos: true, funcionarios: true, usuarios: true } } } }));
  app.post('/academias', async (request, reply) => {
    const input = createSchema.parse(request.body);
    const passwordHash = await argon2.hash(input.admin.senha, { type: argon2.argon2id });
    const academia = await prisma.$transaction(async (tx) => {
      const created = await tx.academia.create({ data: { slug: input.slug, nome: input.nome, nomeFantasia: input.nomeFantasia, cnpj: input.cnpj, telefone: input.telefone, email: input.email, endereco: input.endereco } });
      await tx.usuario.create({ data: { academiaId: created.id, nome: input.admin.nome, username: input.admin.username.toLowerCase(), email: input.admin.email, passwordHash, role: 'ADMIN_ACADEMIA' } });
      return created;
    });
    return reply.status(201).send(academia);
  });
  app.get('/academias/:id', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const result = await prisma.academia.findUnique({ where: { id }, select: { id: true, slug: true, nome: true, nomeFantasia: true, cnpj: true, telefone: true, email: true, endereco: true, cidade: true, estado: true, cep: true, logoUrl: true, status: true, createdAt: true } });
    if (!result) throw new AppError('Academia não encontrada', 404, 'NOT_FOUND');
    return result;
  });
  app.patch('/academias/:id/status', async (request) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const { status } = z.object({ status: z.enum(['ATIVA', 'INATIVA']) }).parse(request.body);
    return prisma.academia.update({ where: { id }, data: { status } });
  });
}
