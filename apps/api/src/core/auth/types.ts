import type { Permissao, UsuarioRole } from '@prisma/client';

export type AuthUser = {
  userId: string;
  academiaId: string | null;
  alunoId: string | null;
  role: UsuarioRole;
  permissoes: Permissao[];
  tokenVersion: number;
};

declare module 'fastify' {
  interface FastifyRequest { authUser: AuthUser }
}

declare module '@fastify/jwt' {
  interface FastifyJWT { payload: AuthUser; user: AuthUser }
}
