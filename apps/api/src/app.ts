import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { AppError } from './core/errors/app-error.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { academiaRoutes } from './modules/academias/academia.routes.js';
import { operationalRoutes } from './modules/operational/operational.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { studentRoutes } from './modules/student/student.routes.js';

export async function buildApp() {
  const app = Fastify({ logger: true });
  await app.register(cors, { origin: env.WEB_ORIGIN, credentials: true });
  await app.register(cookie);
  await app.register(jwt, { secret: env.JWT_ACCESS_SECRET, cookie: { cookieName: 'accessToken', signed: false } });
  app.get('/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(academiaRoutes, { prefix: '/api/v1/admin' });
  await app.register(operationalRoutes, { prefix: '/api/v1' });
  await app.register(dashboardRoutes, { prefix: '/api/v1/dashboard' });
  await app.register(studentRoutes, { prefix: '/api/v1/meu' });
  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);
    if (error instanceof AppError) return reply.status(error.statusCode).send({ error: error.code, message: error.message });
    if (error instanceof ZodError) return reply.status(422).send({ error: 'VALIDATION_ERROR', message: 'Dados inválidos', issues: error.issues });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return reply.status(409).send({ error: 'CONFLICT', message: 'Registro duplicado' });
    return reply.status(500).send({ error: 'INTERNAL_ERROR', message: 'Erro interno do servidor' });
  });
  return app;
}
