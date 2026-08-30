import type { FastifyInstance } from 'fastify';
import { authenticate, allowRoles } from '../../core/auth/guards.js';
import type { Permissao } from '@prisma/client';
import { AppError } from '../../core/errors/app-error.js';
import { peopleRoutes } from './people.routes.js';
import { billingRoutes } from './billing.routes.js';
import { trainingRoutes } from './training.routes.js';
import { classesFinanceRoutes } from './classes-finance.routes.js';

export async function operationalRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);
  app.addHook('preHandler', allowRoles('ADMIN_ACADEMIA', 'FUNCIONARIO'));
  app.addHook('preHandler', async (request) => {
    if (request.authUser.role === 'ADMIN_ACADEMIA') return;
    const path = request.url.split('?')[0] ?? '';
    const permission: Permissao = path.startsWith('/mensalidades') ? 'MENSALIDADES_GERENCIAR'
      : path.startsWith('/treinos') || path.startsWith('/exercicios') ? 'TREINOS_GERENCIAR'
      : path.startsWith('/aulas') ? 'AULAS_GERENCIAR'
      : path.startsWith('/despesas') || path.startsWith('/entradas') ? 'FINANCEIRO_GERENCIAR'
      : 'ALUNOS_GERENCIAR';
    if (!request.authUser.permissoes.includes(permission)) throw new AppError('Permissão insuficiente', 403, 'FORBIDDEN');
  });
  await app.register(peopleRoutes);
  await app.register(billingRoutes);
  await app.register(trainingRoutes);
  await app.register(classesFinanceRoutes);
}
