import type { FastifyInstance } from 'fastify';
import { authenticate, allowRoles, tenantId } from '../../core/auth/guards.js';
import { AppError } from '../../core/errors/app-error.js';
import { prisma } from '../../core/database/prisma.js';

export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);
  app.addHook('preHandler', allowRoles('ADMIN_ACADEMIA', 'FUNCIONARIO'));
  app.addHook('preHandler', async (request) => { if (request.authUser.role === 'FUNCIONARIO' && !request.authUser.permissoes.includes('FINANCEIRO_VISUALIZAR')) throw new AppError('Permissão insuficiente', 403, 'FORBIDDEN'); });
  app.get('/resumo', async (request) => {
    const a = tenantId(request), now = new Date(), start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)), end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    await Promise.all([prisma.mensalidade.updateMany({ where: { academiaId: a, status: 'PENDENTE', vencimento: { lt: now } }, data: { status: 'ATRASADO' } }), prisma.despesa.updateMany({ where: { academiaId: a, status: 'PENDENTE', vencimento: { lt: now } }, data: { status: 'ATRASADO' } })]);
    const [alunosAtivos, novosAlunos, recebidas, pendentes, atrasadas, despesas, outras] = await Promise.all([
      prisma.aluno.count({ where: { academiaId: a, status: 'ATIVO' } }), prisma.aluno.count({ where: { academiaId: a, createdAt: { gte: start, lt: end } } }),
      prisma.mensalidade.aggregate({ where: { academiaId: a, status: 'PAGO', dataPagamento: { gte: start, lt: end } }, _sum: { valor: true }, _count: true }),
      prisma.mensalidade.aggregate({ where: { academiaId: a, status: 'PENDENTE' }, _sum: { valor: true }, _count: true }), prisma.mensalidade.aggregate({ where: { academiaId: a, status: 'ATRASADO' }, _sum: { valor: true }, _count: true }),
      prisma.despesa.aggregate({ where: { academiaId: a, status: 'PAGO', dataPagamento: { gte: start, lt: end } }, _sum: { valor: true } }), prisma.entradaFinanceira.aggregate({ where: { academiaId: a, status: 'RECEBIDO', dataRecebimento: { gte: start, lt: end } }, _sum: { valor: true } }),
    ]);
    const receita = Number(recebidas._sum.valor ?? 0) + Number(outras._sum.valor ?? 0), despesa = Number(despesas._sum.valor ?? 0);
    return { alunosAtivos, novosAlunos, mensalidadesRecebidas: { quantidade: recebidas._count, valor: Number(recebidas._sum.valor ?? 0) }, mensalidadesPendentes: { quantidade: pendentes._count, valor: Number(pendentes._sum.valor ?? 0) }, mensalidadesAtrasadas: { quantidade: atrasadas._count, valor: Number(atrasadas._sum.valor ?? 0) }, receitaMes: receita, despesasMes: despesa, saldo: receita - despesa };
  });
}
