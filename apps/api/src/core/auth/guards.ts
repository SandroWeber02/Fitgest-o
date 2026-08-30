import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Permissao, UsuarioRole } from '@prisma/client';
import { AppError } from '../errors/app-error.js';
import { prisma } from '../database/prisma.js';

export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  await request.jwtVerify();
  const user = request.user;
  const stored = await prisma.usuario.findUnique({
    where: { id: user.userId },
    select: { ativo: true, tokenVersion: true, academia: { select: { status: true } } },
  });
  if (!stored?.ativo || stored.tokenVersion !== user.tokenVersion) throw new AppError('Sessão inválida', 401, 'UNAUTHORIZED');
  if (user.academiaId && stored.academia?.status !== 'ATIVA') throw new AppError('Academia inativa', 403, 'TENANT_INACTIVE');
  request.authUser = user;
}

export function allowRoles(...roles: UsuarioRole[]) {
  return async (request: FastifyRequest) => {
    if (!roles.includes(request.authUser.role)) throw new AppError('Acesso negado', 403, 'FORBIDDEN');
  };
}

export function allowPermission(permission: Permissao) {
  return async (request: FastifyRequest) => {
    const { role, permissoes } = request.authUser;
    if (role !== 'ADMIN_ACADEMIA' && !permissoes.includes(permission)) throw new AppError('Permissão insuficiente', 403, 'FORBIDDEN');
  };
}

export function tenantId(request: FastifyRequest) {
  if (!request.authUser.academiaId) throw new AppError('Contexto de academia ausente', 403, 'TENANT_REQUIRED');
  return request.authUser.academiaId;
}
