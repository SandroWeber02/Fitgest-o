import type { FastifyInstance, FastifyReply } from 'fastify';
import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { z } from 'zod';
import { prisma } from '../../core/database/prisma.js';
import { AppError } from '../../core/errors/app-error.js';
import { authenticate } from '../../core/auth/guards.js';
import { env } from '../../config/env.js';
import type { AuthUser } from '../../core/auth/types.js';

const loginSchema = z.object({ academia: z.string().min(2).max(80), username: z.string().min(2).max(80), senha: z.string().min(8) });
const superLoginSchema = loginSchema.omit({ academia: true });
const refreshSchema = z.object({ refreshToken: z.string().min(32).optional() });
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

async function issueTokens(app: FastifyInstance, reply: FastifyReply, user: { id: string; academiaId: string | null; alunoId: string | null; role: AuthUser['role']; permissoes: AuthUser['permissoes']; tokenVersion: number }) {
  const payload: AuthUser = { userId: user.id, academiaId: user.academiaId, alunoId: user.alunoId, role: user.role, permissoes: user.permissoes, tokenVersion: user.tokenVersion };
  const accessToken = app.jwt.sign(payload, { expiresIn: env.ACCESS_TOKEN_TTL });
  const refreshToken = randomBytes(48).toString('base64url');
  await prisma.refreshToken.create({ data: { usuarioId: user.id, tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86_400_000) } });
  const secure = env.NODE_ENV === 'production';
  reply.setCookie('accessToken', accessToken, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 15 * 60 });
  reply.setCookie('refreshToken', refreshToken, { httpOnly: true, secure, sameSite: 'lax', path: '/api/v1/auth', maxAge: env.REFRESH_TOKEN_DAYS * 86_400 });
  return { accessToken, expiresIn: env.ACCESS_TOKEN_TTL };
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const academia = await prisma.academia.findUnique({ where: { slug: input.academia.toLowerCase() } });
    if (!academia || academia.status !== 'ATIVA') throw new AppError('Credenciais inválidas', 401, 'INVALID_CREDENTIALS');
    const user = await prisma.usuario.findUnique({ where: { academiaId_username: { academiaId: academia.id, username: input.username.toLowerCase() } } });
    if (!user?.ativo || !(await argon2.verify(user.passwordHash, input.senha))) throw new AppError('Credenciais inválidas', 401, 'INVALID_CREDENTIALS');
    await prisma.usuario.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return issueTokens(app, reply, user);
  });

  app.post('/super-admin/login', async (request, reply) => {
    const input = superLoginSchema.parse(request.body);
    const user = await prisma.usuario.findFirst({ where: { academiaId: null, username: input.username.toLowerCase(), role: 'SUPER_ADMIN' } });
    if (!user?.ativo || !(await argon2.verify(user.passwordHash, input.senha))) throw new AppError('Credenciais inválidas', 401, 'INVALID_CREDENTIALS');
    return issueTokens(app, reply, user);
  });

  app.post('/refresh', async (request, reply) => {
    const body = refreshSchema.parse(request.body ?? {});
    const raw = body.refreshToken ?? request.cookies.refreshToken;
    if (!raw) throw new AppError('Refresh token ausente', 401, 'UNAUTHORIZED');
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(raw) }, include: { usuario: { include: { academia: true } } } });
    if (!stored || stored.revokedAt || stored.expiresAt <= new Date() || !stored.usuario.ativo || (stored.usuario.academia && stored.usuario.academia.status !== 'ATIVA')) throw new AppError('Refresh token inválido', 401, 'UNAUTHORIZED');
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    return issueTokens(app, reply, stored.usuario);
  });

  app.get('/me', { preHandler: [authenticate] }, async (request) => prisma.usuario.findUnique({
    where: { id: request.authUser.userId },
    select: { id: true, nome: true, username: true, email: true, role: true, permissoes: true, alunoId: true, funcionarioId: true, academia: { select: { id: true, nomeFantasia: true, slug: true, logoUrl: true } } },
  }));

  app.post('/logout', { preHandler: [authenticate] }, async (request, reply) => {
    const body = refreshSchema.parse(request.body ?? {});
    if (body.refreshToken) await prisma.refreshToken.updateMany({ where: { usuarioId: request.authUser.userId, tokenHash: hashToken(body.refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
    reply.clearCookie('accessToken', { path: '/' });
    reply.clearCookie('refreshToken', { path: '/api/v1/auth' });
    return { success: true };
  });
}
